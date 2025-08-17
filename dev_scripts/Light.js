'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

 (function() {

    var SHADOW_MAP_WIDTH = 4096;
    var SHADOW_MAP_HEIGHT = 4096;
    var CLIP_DIST_OF_MEASURING_CAMERA = 50;

    var debugShadowMeasureBox = null;
    var lightCameraHelper = null;
    var measureCameraHelper = null;
    var updateDebugDrawCameras = true;
    var shadowMapCameraDistFromScene = 100.0;

    var FrustrumCorner = {
        NEAR_TOP_LEFT:0,
        NEAR_TOP_RIGHT:1,
        NEAR_BOTTOM_LEFT:2,
        NEAR_BOTTOM_RIGHT:3,

        FAR_TOP_LEFT:4,
        FAR_TOP_RIGHT:5,
        FAR_BOTTOM_LEFT:6,
        FAR_BOTTOM_RIGHT:7,

        COUNT: 8,
    };

    var tempVec1 = new THREE.Vector3();
    var tempVec2 = new THREE.Vector3();
    var tempMat1 = new THREE.Matrix4();
    var tempBox1 = new THREE.Box3();

    SmartVizX.Light = function(threeScn, rendr, mainCam, mainSmrtScn, sky, ipHandler, lightSettings)   {

        var threeScene = threeScn;
        var renderer = rendr;
        var mainCamera = mainCam;
        var mainSmartScene = mainSmrtScn;
        var vivizSky = sky;
        var shadowMapFrustrumMeasuringCamera;
        var lightShadowMapViewer;
        var sunLight;
        var secondaryDirLight;
        var lightDirection = new THREE.Vector3();
        var inputHandler = ipHandler;
        var hsLightSettings = lightSettings;
        var lightEnabled = true;
        var ambientLight;

        var frustrumCorners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
        var transformedFrustrumCorners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
        var computedLightFrustrumBox = new THREE.Box3();

        var boundCorners = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];

        var scope = this;

        (function() {

            shadowMapFrustrumMeasuringCamera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 1, 1 + CLIP_DIST_OF_MEASURING_CAMERA );
            shadowMapFrustrumMeasuringCamera.updateProjectionMatrix();

            if (SmartVizX.Settings.shadowMapEnabled)   {
                renderer.shadowMap.enabled = true;
                renderer.shadowMapSoft = true;
                renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            }

            initLight();

            inputHandler.addOnEvent('onKeyUp', onKeyUp);
            lightEnabled = true;
        })();

        scope.Light_renderInternal = function()    {

            if (SmartVizX.Settings.shadowMapEnabled)   {
                shadowMapFrustrumMeasuringCamera.position.copy(mainCamera.position);
                shadowMapFrustrumMeasuringCamera.quaternion.copy(mainCamera.quaternion);
                shadowMapFrustrumMeasuringCamera.updateMatrix();
                shadowMapFrustrumMeasuringCamera.updateMatrixWorld(true);
            }

            tempVec2.set(0.0, 0.0, 0.0);
            lightDirection.copy(tempVec2);
            lightDirection.sub(vivizSky.getSunPosition());

            lightDirection.normalize();

            tempVec1.copy(lightDirection);
            tempVec1.multiplyScalar(shadowMapCameraDistFromScene);
            tempVec1.negate();
            tempVec1.add(tempVec2);

            if (sunLight)   {
                sunLight.position.copy(tempVec1);
                sunLight.target.position.copy(tempVec2);

                secondaryDirLight.position.set(-tempVec1.x, tempVec1.y, -tempVec1.z);
                secondaryDirLight.target.position.set(tempVec2);
            }

            //updateShadowCamera();

            if (lightShadowMapViewer && shadowMapFrustrumMeasuringCamera && SmartVizX.Settings.shadowMapEnabled)   {
                lightShadowMapViewer.render( renderer );
            }
        }

        scope.Light_setEnabledInternal = function(enabled)  {
            if (lightEnabled != enabled)    {
                if (lightEnabled)   {
                    threeScene.remove(sunLight);
                    threeScene.remove(secondaryDirLight);
                    //threeScene.remove(ambientLight);
                }
                else {
                    threeScene.add(sunLight);
                    threeScene.add(secondaryDirLight);
                    //threeScene.add(ambientLight);
                }
            }
            lightEnabled = enabled;
        }

        function initLight() {
            ambientLight = new THREE.AmbientLight(0x808080);
            threeScene.add(ambientLight);

            sunLight = new THREE.DirectionalLight(0x808080,1);
            sunLight.position.set(100, 100, 100);
            sunLight.target.position.set(0, 0, 0);

            threeScene.add(sunLight);

            secondaryDirLight = new THREE.DirectionalLight(0x808080,1);
            secondaryDirLight.position.set(-100, 100, 100);
            secondaryDirLight.target.position.set(0, 0, 0);

            threeScene.add(secondaryDirLight);

            if (SmartVizX.Settings.showDebugShadowMapHelper)    {
                threeScene.add( new THREE.DirectionalLightHelper(sunLight, 0.2) );
            }
            if (SmartVizX.Settings.shadowMapEnabled)   {
                sunLight.castShadow = true;
                sunLight.shadow.camera.left = -90; // or whatever value works for the scale of your scene
                sunLight.shadow.camera.right = 110;
                sunLight.shadow.camera.top = 90;
                sunLight.shadow.camera.bottom = -75;
                sunLight.shadow.mapSize.width = SHADOW_MAP_WIDTH;
                sunLight.shadow.mapSize.height = SHADOW_MAP_HEIGHT;
                sunLight.shadow.camera.near = 10.0;
                sunLight.shadow.camera.far = 750.0;
                sunLight.shadow.camera.updateProjectionMatrix();
                sunLight.shadow.bias = 0.00001;
                sunLight.shadowDarkness = 0.1;
                //sunLight.shadow.camera.shadowCameraVisible   = true;
                sunLight.shadow.camera.castShadow = true;
                //sunLight.shadow.radius = 1;
            }

            lightDirection.copy(sunLight.target.position);
            lightDirection.sub(sunLight.position);

            lightDirection.normalize();

            //var hemisphereLight = new THREE.HemisphereLight(hsLightSettings["hsLightSkyColor"], hsLightSettings["hsLightGroundColor"], hsLightSettings["hsLightIntensity"]);
			//hemisphereLight.color.setHSL( 0.6, 1, 0.6 );
			//hemisphereLight.groundColor.setHSL( 0.095, 1, 0.75 );
			//hemisphereLight.position.set( 0, 5000, 0 );*/
            //threeScene.add(hemisphereLight);

            createShadowMapViewer();
        }

        function createShadowMapViewer() {
            if (SmartVizX.Settings.showDebugShadowMapHelper && sunLight)   {
        		lightShadowMapViewer = new THREE.ShadowMapViewer( sunLight );

        		lightShadowMapViewer.size.width = container.clientWidth/4;
        		lightShadowMapViewer.size.height = (container.clientHeight/container.clientWidth) * container.clientHeight/4;
                lightShadowMapViewer.position.x = 10;
        		lightShadowMapViewer.position.y = 10;
        		lightShadowMapViewer.update();
            }
    	}

        function createLightCameraHelper()  {
            if (SmartVizX.Settings.showDebugShadowMapHelper)    {
                if (lightCameraHelper == undefined || lightCameraHelper == null)    {

                    if (sunLight)   {
                        lightCameraHelper = new THREE.CameraHelper(sunLight.shadow.camera);

                        measureCameraHelper = new THREE.CameraHelper(shadowMapFrustrumMeasuringCamera);
                        SmartVizX.Settings.debugMeshPool.addDebugMesh(lightCameraHelper);
                        SmartVizX.Settings.debugMeshPool.addDebugMesh(measureCameraHelper);
                    }
                }
                else {
                    if (updateDebugDrawCameras) {
                        lightCameraHelper.update();
                        measureCameraHelper.update();
                    }
                }
            }
        }

        function onKeyUp(keyData) {
            if (keyData.keyCode == 187)  {//+
                updateDebugDrawCameras = !updateDebugDrawCameras;
            }
        }
    }

    SmartVizX.Light.prototype.render = function()  {
        this.Light_renderInternal();
    }

    SmartVizX.Light.prototype.setEnabled = function(enabled)  {
        this.Light_setEnabledInternal(enabled);
    }

})();
