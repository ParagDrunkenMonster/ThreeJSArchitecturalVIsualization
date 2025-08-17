'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

 (function() {

     var sunRiseInclination = 0.49;
     var sunSetInclination = -0.49;
     var sunInclChangeSpeed = 0.05;

     var tempQuat1 = new THREE.Quaternion();
     var tempEuler = new THREE.Euler();

    SmartVizX.Sky = function(app, threeScn, skyCam)   {
        SmartVizX.EventHandler.call(this);

        var application = app;
        var threeScene = threeScn;
        var skyCamera = skyCam;
        var skyMesh;
        var sunDialOn = false;
        var sunInclChangeDir;

        var defaultInclination = 0.25;
        var defaultAzimuth = 0.25;

        var scope = this;

        var skyEffectParams  = {
					turbidity: 10,
					reileigh: 2,
					mieCoefficient: 0.005,
					mieDirectionalG: 0.8,
					luminance: 1,
					inclination: defaultInclination,//0.49, // elevation / inclination
					azimuth: defaultAzimuth, // Facing front,
				};

		var distance = 400000;
        var sunSpherePos = new THREE.Vector3();

        (function() {

            var northAngle = 0.0;

            var settings = application.getSettings();
            if (settings)   {
                if (settings.sunAzimuth)    {
                    defaultAzimuth = settings.sunAzimuth;
                    skyEffectParams.azimuth = defaultAzimuth;
                }

                if (settings.sunInclination)    {
                    defaultInclination = settings.sunInclination;
                    skyEffectParams.inclination = defaultAzimuth;
                }

                if (settings.northAngle)  {
                    northAngle = settings.northAngle;
                }
            }

            skyMesh = new THREE.Sky();
            threeScene.add( skyMesh.mesh );


            var uniforms = skyMesh.uniforms;
			uniforms.turbidity.value = skyEffectParams.turbidity;
			uniforms.reileigh.value = skyEffectParams.reileigh;
			uniforms.luminance.value = skyEffectParams.luminance;
			uniforms.mieCoefficient.value = skyEffectParams.mieCoefficient;
			uniforms.mieDirectionalG.value = skyEffectParams.mieDirectionalG;

			updateSunPosition();

            application.getViVizUI().addOnEvent('onSunDial', onSunDial);

        })();

        function updateSunPosition()    {
            var theta = Math.PI * ( skyEffectParams.inclination - 0.5 );
			var phi = 2 * Math.PI * ( skyEffectParams.azimuth - 0.5 );

            sunSpherePos.x = distance * Math.cos( phi );
			sunSpherePos.y = distance * Math.sin( phi ) * Math.sin( theta );
			sunSpherePos.z = distance * Math.sin( phi ) * Math.cos( theta );

            skyMesh.uniforms.sunPosition.value.copy( sunSpherePos );
        }

        function onSunDial(data)    {
            skyEffectParams.inclination = sunRiseInclination;
            sunInclChangeDir = sunSetInclination - sunRiseInclination;
            sunInclChangeDir = sunInclChangeDir/Math.abs(sunInclChangeDir);
            sunDialOn = true;
        }

        scope.Sky_updateInternal = function(delta_time) {
            if (sunDialOn)    {
                skyEffectParams.inclination = skyEffectParams.inclination + sunInclChangeDir * sunInclChangeSpeed * delta_time;
                var currDir = sunSetInclination - skyEffectParams.inclination;
                if (Math.sign(currDir) != Math.sign(sunInclChangeDir))   {
                    skyEffectParams.inclination = defaultInclination;
                    sunDialOn = false;
                }
                updateSunPosition();
            }

            var camRot = skyCamera.getWorldQuaternion();
            tempEuler.setFromQuaternion ( camRot, 'ZXY' );

            application.getViVizUI().setCompasAngle((tempEuler.y * 180/Math.PI) - 90);
        }

        scope.Sky_getSunPositionInternal = function()   {
            return sunSpherePos;
        }
    }

    SmartVizX.Sky.prototype = Object.create( SmartVizX.EventHandler.prototype );
    SmartVizX.Sky.prototype.constructor = SmartVizX.Sky;

    SmartVizX.Sky.prototype.update = function(delta_time)  {
        SmartVizX.EventHandler.prototype.update.call(this, delta_time);
        this.Sky_updateInternal(delta_time);
    }

    SmartVizX.Sky.prototype.setEnabled = function(enabled) {
        SmartVizX.EventHandler.prototype.setEnabled.call(this, enabled);
    }

    SmartVizX.Sky.prototype.getEnabled = function() {
        return SmartVizX.EventHandler.prototype.getEnabled.call(this);
    }

    SmartVizX.Sky.prototype.dispose = function() {
        SmartVizX.EventHandler.prototype.dispose.call(this);
    }

    SmartVizX.Sky.prototype.getSunPosition = function() {
        return this.Sky_getSunPositionInternal();
    }
})();
