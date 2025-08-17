'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.Application = function(container, szLoader)   {

    var mainCamera;
    var skyCamera;
    var threeScene;
    var skyScene;
    var rootSceneNode;
    var skyRootNode;
    var renderer;
    var cannonWorld;
    var cameraController;
    var smartViZXProject;
    var container = container;
    var vivizInputHandler;
    var stateMachine;
    var windowSize;
    var vivizUI;
    var sky;
    var light;

    var camControllers;
    var currCameraController = -1;

    var characterController = null;

    var map = null;

    var stateMachineStarted = false;
    var initialViewLoaded = false;

    var skyEnabled = true;

    var scope = this;

    scope.initialize = function()    {
        initInternal();
    }

    function initInternal() {
        skyEnabled = true;
        mainCamera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.05, 1500 );
        skyCamera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 100000, 500000 );
        threeScene = new THREE.Scene();
        skyScene = new THREE.Scene();
        rootSceneNode = new SmartVizX.SceneNode(false);
        skyRootNode = new SmartVizX.SceneNode(false);
        renderer = new THREE.WebGLRenderer({antialias: true});
        cannonWorld = new CANNON.World();
        vivizInputHandler = new SmartVizX.ViViZInputHandler(renderer.domElement);
        windowSize = new THREE.Vector2(container.clientWidth, container.clientHeight);

        //threeScene.fog = new THREE.FogExp2( 0xefd1b5, 0.003);

        threeScene.matrixAutoUpdate = SmartVizX.Settings.enableAutoSceneUpdate;

        cannonWorld.gravity.set(0,-10,0);
        cannonWorld.broadphase = new CANNON.NaiveBroadphase();

        SmartVizX.Settings.debugMeshPool = new SmartVizX.DebugMeshPool(threeScene);

        cannonWorld.solver.tolerance = 0.000001;
        cannonWorld.quatNormalizeSkip = 0;

        cannonWorld.addContactMaterial(SmartVizX.Settings.worldCharacterContactMaterial);
        // Set for all contact materals
        for(var i=0; i<cannonWorld.contactmaterials.length; i++){
            var cm = cannonWorld.contactmaterials[i];
            cm.contactEquationStiffness = 1000000;
            cm.frictionEquationStiffness = 1000000;
            cm.contactEquationRelaxation = 3;
            cm.frictionEquationRelaxation = 3;
        }

        container.appendChild( renderer.domElement );
        rootSceneNode.tempName = "RootSceneNode";

        threeScene.add(rootSceneNode.getThreeNode());


        renderer.setPixelRatio( window.devicePixelRatio );
        renderer.setSize( container.clientWidth, container.clientHeight );
        renderer.setClearColor( 0x000000 );
        renderer.autoClearColor = false;

        // controls, camera
        //cameraController = new THREE.OrbitControls( mainCamera, renderer.domElement );
        //cameraController.target.set( 0, 12, 0 );
        mainCamera.position.set( 2, 10, 108 );
        //cameraController.update();

        camControllers = [new SmartVizX.ViViZCameraController(mainCamera),  new SmartVizX.DebugCameraController(mainCamera, renderer.domElement)];

        vivizUI = new SmartVizX.ViViZUI(container);

        InitializeStateMachine();
        smartViZXProject = new SmartVizX.Project(rootSceneNode, cannonWorld, onSceneLoaded, szLoader);
        smartViZXProject.loadFile();

        window.addEventListener( 'resize', onWindowResize, false );

        vivizInputHandler.setEnabled(true);

        characterController = new SmartVizX.CharacterController(cannonWorld, rootSceneNode, 0.1, 1.6, vivizInputHandler);
        characterController.setEnabled(false);
        //camControllers[0].cameraAttachToNode(testCharController.getCameraAttachNode());

        map = new SmartVizX.Map(container, scope, vivizInputHandler);

        //vivizInputHandler.addOnEvent('onTouchUp', onTouchUp);

        animate();
    }

    scope.setSkyEnabled = function(enabled) {
        skyEnabled = enabled;
    }

    scope.getProject = function()    {
        return smartViZXProject;
    }

    scope.getCurrentCameraController = function()   {
        return camControllers[currCameraController];
    }

    scope.getViViZCameraController = function()   {
        return camControllers[0];
    }

    scope.getWindowSize = function() {
        return windowSize;
    }

    scope.isDebugCameraEnabled = function()  {
        return camControllers[1].getEnabled();
    }

    scope.getViVizUI = function()    {
        return vivizUI;
    }

    scope.getCharacterController = function()    {
        return characterController;
    }

    scope.getMap = function()    {
        return map;
    }

    scope.getSettings = function()  {
        return smartViZXProject.getSettings();
    }

    scope.setLightEnabled = function(enabled)   {
        if (light)  {
            light.setEnabled(enabled);
        }
    }

    var lastCallTime = 0;
    function animate() {
        var minDT = 1 /30.0;
        var now = Date.now() / 1000;

        if(!lastCallTime){
            requestAnimationFrame( animate );
            lastCallTime = now;
            return;
        }

        var timeSinceLastCall = now - lastCallTime;
        var timeSinceLastCall = timeSinceLastCall > minDT?minDT:timeSinceLastCall;
        animateInternal(timeSinceLastCall);

        lastCallTime = now;
        requestAnimationFrame( animate );
    }


    function animateInternal(timeSinceLastCall) {

        render();

        if (vivizUI)
            vivizUI.update(timeSinceLastCall);

        if (stateMachine)
            stateMachine.update(timeSinceLastCall);

        if (vivizInputHandler)
            vivizInputHandler.update(timeSinceLastCall);

        var max_sub_steps = 2;
        if (cannonWorld)    {
            var phyStep = 1/30.0;
            cannonWorld.step(phyStep, timeSinceLastCall, max_sub_steps);
        }

        if (smartViZXProject)
            smartViZXProject.update(timeSinceLastCall);

        if (camControllers[currCameraController])
            camControllers[currCameraController].update(timeSinceLastCall);

        if (characterController)
            characterController.update(timeSinceLastCall);

        if (map)    {
            map.update(timeSinceLastCall);
        }

        if (sky)    {
            sky.update(timeSinceLastCall);
        }

        //console.log('Update Count : ' + SmartVizX.Settings.sceneNodeUpdateCount + ', pos Update Count : ' + SmartVizX.Settings.sceneNodePositionUpdateCount + ', physics pos update count : ' + SmartVizX.Settings.sceneNodePhysicsPositionUpdateCount);
        SmartVizX.Settings.sceneNodeUpdateCount = 0;
        SmartVizX.Settings.sceneNodePositionUpdateCount = 0;
        SmartVizX.Settings.sceneNodePhysicsPositionUpdateCount = 0;
    }

    function render() {
        if (skyCamera)  {
            skyCamera.position.set(0.0, 0.0, 0.0);
            skyCamera.quaternion.copy(mainCamera.quaternion);
            skyCamera.updateMatrix();
        }

        if (renderer && skyScene && skyCamera && threeScene && mainCamera)   {
            renderer.clearColor();
            if (skyEnabled) {
                renderer.render(skyScene, skyCamera);
            }
            renderer.render( threeScene, mainCamera );
        }

        if (light)  {
            light.render();
        }
    }

    function onWindowResize() {
        mainCamera.aspect = container.clientWidth / container.clientHeight;
        mainCamera.updateProjectionMatrix();
        renderer.setSize( container.clientWidth, container.clientHeight );

        windowSize.set(container.clientWidth, container.clientHeight);

        if (vivizUI)    {
            vivizUI.onWindowResize();
        }
        if (map)    {
            map.onWindowResize();
        }
    }

    function swapCameraControllers()    {
        if (currCameraController == -1) {
            camControllers[1].setEnabled(false);
            camControllers[0].setEnabled(true);
            currCameraController = 0;
        }
        else {
            currCameraController = 1 - currCameraController;
            camControllers[1- currCameraController].setEnabled(false);
            camControllers[currCameraController].setEnabled(true);
        }
    }

    function onKeyUp(keyData) {
        if (keyData.keyCode == 27)  {//escKey
            swapCameraControllers();
        }
        /*if (keyData.keyCode == 109) { //-
            vivizUI.setLoadingVisible(true);
        }*/
    }

    // -------------------------------------------------------------------------------------------------------------------
    // Initialize State Machine
    function InitializeStateMachine()   {
        if (stateMachine == undefined || stateMachine == null)  {
            stateMachine = new SmartVizX.StateMachine();
            stateMachine.addState(new SmartVizX.MainViewState(scope, vivizInputHandler));
            stateMachine.addState(new SmartVizX.BuildingViewState(scope, vivizInputHandler));
            stateMachine.addState(new SmartVizX.FloorViewState(scope, vivizInputHandler));
            stateMachine.addState(new SmartVizX.ApartmentViewState(scope, vivizInputHandler));
            stateMachine.addState(new SmartVizX.WalkthroughState(scope, vivizInputHandler));
            stateMachine.addState(new SmartVizX.BalconyViewState(scope, vivizInputHandler));
            stateMachine.addState(new SmartVizX.FreeApartmentWalkState(scope, vivizInputHandler));
        }
    }

    function onSceneLoaded(scene, isMain)   {
        if (isMain) {
            var settings = scope.getSettings();
            if (settings)   {
                if (settings.cameraFOV) {
                    mainCamera.fov = settings.cameraFOV;
                    skyCamera.fov = settings.cameraFOV;

                    mainCamera.updateProjectionMatrix();
                    skyCamera.updateProjectionMatrix();
                }

                if (settings.northAngle)    {
                    var ort = new THREE.Quaternion();
                    ort.setFromAxisAngle(new THREE.Vector3(0.0, 1.0, 0.0), THREE.Math.degToRad(settings.northAngle));
                    scene.setOrientation(ort);
                }
            }

            swapCameraControllers();
            vivizInputHandler.addOnEvent('onKeyUp', onKeyUp);
            vivizUI.fadeToTransparent();
            vivizUI.setEnabled(true);

            skyScene.add(skyRootNode.getThreeNode());

            sky = new SmartVizX.Sky(scope, skyScene, skyCamera);
            light = new SmartVizX.Light(threeScene, renderer, mainCamera, scene, sky, vivizInputHandler, settings);


            /*var priority = [      SmartVizX.ApplicationSceneData.SceneTypes.ST_Building
                                , SmartVizX.ApplicationSceneData.SceneTypes.ST_Floor
                                , SmartVizX.ApplicationSceneData.SceneTypes.ST_Roof
                                , SmartVizX.ApplicationSceneData.SceneTypes.ST_NonSelectableFloor
                                , SmartVizX.ApplicationSceneData.SceneTypes.ST_FloorInnerShell
                                , SmartVizX.ApplicationSceneData.SceneTypes.ST_Others];*/

            scope.getViVizUI().setLoadingVisible(true);
        }
        else {
            if (stateMachineStarted === false) {
                if (SmartVizX.Utils.isAllSceneTypesLoaded(smartViZXProject, SmartVizX.ApplicationSceneData.SceneTypes.ST_Building))  {
                    stateMachine.changeState('MainViewState', {scene:smartViZXProject.getMainScene()});
                    stateMachineStarted = true;

                    //Temp please remove
                    /*smartViZXProject.startBatchingTextures();
                    scope.getViVizUI().setLoadingVisible(false);
                    initialViewLoaded = true;*/
                }
            }
            else {
                if (initialViewLoaded === false)    {
                    if (SmartVizX.Utils.isAllSceneTypesLoaded(smartViZXProject, SmartVizX.ApplicationSceneData.SceneTypes.ST_Building))  {
                        if (SmartVizX.Utils.isAllSceneTypesLoaded(smartViZXProject, SmartVizX.ApplicationSceneData.SceneTypes.ST_Floor))  {
                            if (SmartVizX.Utils.isAllSceneTypesLoaded(smartViZXProject, SmartVizX.ApplicationSceneData.SceneTypes.ST_Roof))  {
                                if (SmartVizX.Utils.isAllSceneTypesLoaded(smartViZXProject, SmartVizX.ApplicationSceneData.SceneTypes.ST_NonSelectableFloor))  {
                                    //smartViZXProject.setSceneBatchLoadSize(2);
                                    smartViZXProject.startBatchingTextures();
                                    scope.getViVizUI().setLoadingVisible(false);
                                    initialViewLoaded = true;
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    function onTouchUp(touchData)
    {
        /*var camera = scope.getCurrentCameraController().getCamera();
        if (camera) {
            var project = scope.getProject();
            var windowSize = scope.getWindowSize();

            var rayData =  SmartVizX.Utils.getRayFromCamera(camera, touchData, windowSize);

            var result = {};
            if (rayData && project.rayCast(rayData.origin, rayData.direction, result)) {
                if (result) {
                    console.log(result);
                }
            }
        }*/
    }

    // -------------------------------------------------------------------------------------------------------------------
}
