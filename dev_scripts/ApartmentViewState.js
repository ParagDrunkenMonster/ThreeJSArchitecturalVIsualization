'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.ApartmentViewState = function(application, inputHandler)   {
    SmartVizX.State.call(this, 'ApartmentViewState');
    var inputHandler = inputHandler;
    var application = application;
    var apartmentScene = null;
    var mouse = new THREE.Vector2();
    var enableTouch = false;
    var cameraDataArr = null;
    var currCameraIndex = -1;
    var currSceneMode = -1;
    var scope = this;
    var furnishedUnFurnishedScenes = [null, null];// 0 == furnished, 1 == unfurnished
    var allPaths = null;
    var debugPathFollower = null;
    var backStateData = null;
    var gotoStateAfterFadeData = {};
    var floorScene = null;

    function onToggleFurniture(data)  {
        var newMode = currSceneMode + 1;
        newMode = newMode % (furnishedUnFurnishedScenes.length);
        enableSceneMode({mode:newMode});
    }

    function enableSceneMode(data)  {
        var newMode = data.mode;
        if (currSceneMode != newMode && newMode <= 1 && newMode >= 0) {
            if (setVisibleToMode(newMode, true))    {
                setVisibleToMode(1 - newMode, false);
                currSceneMode = newMode;
                return true;
            }
        }

        return false;
    }

    function setVisibleToMode(mode, visible) {
        var newModeScenes = furnishedUnFurnishedScenes[mode];
        if (newModeScenes && newModeScenes.length > 0)  {
            var count = newModeScenes.length;
            var enabled = false;
            for (var i = 0; i < count; i++) {
                if (newModeScenes[i]) {
                    newModeScenes[i].setVisible(visible);
                    enabled = true;
                }
            }
            return enabled;
        }

        return false;
    }

    function onTouchUp(touchData)   {

    }

    function onTargetReached(data)  {
        enableTouch = true;
    }

    function onPointerMove(touchData) {

        if (!enableTouch || apartmentScene == null || apartmentScene == undefined)
            return;
    }

    function onBack(data)   {
        if (!enableTouch)
            return;

        if (SmartVizX.Utils.isValidBackStateData(backStateData))    {
            scope.changeState(backStateData.state, backStateData);
        }
    }

    function onNext(data)   {
        if (!enableTouch)
            return;

        //(camController, cameraDataArr, currCameraIndex, nextOrPrv)
        var camController = application.getViViZCameraController();
        var result = SmartVizX.Utils.switchView(camController, cameraDataArr, currCameraIndex, true);
        if (result.result)   {
            enableTouch = false;
            currCameraIndex = result.newCameraIndex
        }
    }

    function onPrevious(data)   {
        if (!enableTouch)
            return;

        var camController = application.getViViZCameraController();
        var result = SmartVizX.Utils.switchView(camController, cameraDataArr, currCameraIndex, false);
        if (result.result)   {
            enableTouch = false;
            currCameraIndex = result.newCameraIndex
        }
    }

    function onStartTour(data) {
        if (!enableTouch)
            return;

        var data = {scene:apartmentScene, currFurnitureSceneMode:currSceneMode, backStateData:{state:scope.getName(), scene:apartmentScene, parentScene:floorScene, currFurnitureSceneMode:currSceneMode}};
        if (scope.canChangeState('WalkthroughState', data))   {
            application.getViVizUI().fadeToBlack();
            gotoStateAfterFadeData = {state:'WalkthroughState', hideOtherApartments:true, data:data};
        }
    }

    function onFadedToBlack(data) {
        if (scope.canChangeState(gotoStateAfterFadeData.state, gotoStateAfterFadeData.data))   {
            if (floorScene && gotoStateAfterFadeData.hideOtherApartments) {
                var allApartmentScenes = SmartVizX.Utils.getImmediateChildScenesOfType(floorScene, SmartVizX.ApplicationSceneData.SceneTypes.ST_Apartment);
                if (allApartmentScenes)  {
                    var apartmentCount = allApartmentScenes.length;
                    for (var i = 0; i < apartmentCount; i++)    {
                        if (allApartmentScenes[i] != apartmentScene)    {
                            allApartmentScenes[i].setPhysicsEnabled(false, true);
                            allApartmentScenes[i].setVisible(false);
                        }
                    }
                }
            }

            scope.changeState(gotoStateAfterFadeData.state, gotoStateAfterFadeData.data);
        }
    }

    function onRoomSelected(data)   {
        if (data && data.vantagePoint)  {
            var camController = application.getViViZCameraController();
            var scnData = {scene:apartmentScene, currFurnitureSceneMode:currSceneMode, vantagePoint:data.vantagePoint, backStateData:{state:scope.getName(), scene:apartmentScene, parentScene:floorScene, currFurnitureSceneMode:currSceneMode}};

            if (scope.canChangeState('FreeApartmentWalkState', scnData))   {
                application.getViVizUI().fadeToBlack();
                gotoStateAfterFadeData = {state:'FreeApartmentWalkState', hideOtherApartments:true, data:scnData};
            }
        }
    }

    function onHighlightRoom(data)  {

    }

    var tempFollowNode = null;
    scope.enterStateInternal = function(prvState, data) {
        inputHandler.addOnEvent('onTouchUp', onTouchUp);
        inputHandler.addOnEvent('onPointerMove', onPointerMove);
        inputHandler.addOnEvent('onNext', onNext);
        inputHandler.addOnEvent('onPrevious', onPrevious);
        inputHandler.addOnEvent('onBack', onBack);
        inputHandler.addOnEvent('enableSceneMode', enableSceneMode);
        inputHandler.addOnEvent('onStartTour', onStartTour);

        var camController = application.getViViZCameraController();
        if (camController)  {
            camController.addOnEvent('onTargetReached', onTargetReached);
            camController.addOnEvent('onTargetAlmostReached', onTargetReached);
        }

        apartmentScene = data.scene;
        if (SmartVizX.Utils.isValidBackStateData(data.backStateData))    {
            backStateData = data.backStateData;
        }
        enableTouch = false;
        currCameraIndex = -1;
        currSceneMode = -1;

        floorScene = data.parentScene;

        allPaths = SmartVizX.Utils.getAllPathsDatasForScene(apartmentScene);
        if (allPaths == null || allPaths == undefined)
            allPaths = [];

        var walkPath = SmartVizX.Utils.getWalkthroughPathForScene(apartmentScene);
        if (walkPath)   {
            allPaths.push(walkPath);
        }
        SmartVizX.Utils.setAllPathDebugVisible(allPaths, true);

        cameraDataArr = SmartVizX.Utils.getSceneNodeFromSceneData(apartmentScene, 'Cameras/Camera');
        var camController = application.getViViZCameraController();
        var result = SmartVizX.Utils.switchView(camController, cameraDataArr, currCameraIndex, onTargetReached, true);
        if (result.result)   {
            enableTouch = false;
            currCameraIndex = result.newCameraIndex;
        }

        furnishedUnFurnishedScenes[0] = SmartVizX.Utils.getImmediateChildScenesOfType(apartmentScene, SmartVizX.ApplicationSceneData.SceneTypes.ST_FurnishedInnerShell);
        furnishedUnFurnishedScenes[1] = SmartVizX.Utils.getImmediateChildScenesOfType(apartmentScene, SmartVizX.ApplicationSceneData.SceneTypes.ST_UnFurnishedInnerShell);

        var furnitures = SmartVizX.Utils.getImmediateChildScenesOfType(apartmentScene, SmartVizX.ApplicationSceneData.SceneTypes.ST_Furniture);
        furnishedUnFurnishedScenes[0] = furnishedUnFurnishedScenes[0].concat(furnitures);

        if (data['currFurnitureSceneMode']) {
            enableSceneMode({mode:data['currFurnitureSceneMode']});
        }
        else if (enableSceneMode({mode:0}) == false) {
            enableSceneMode({mode:1});
        }


        if (allPaths && allPaths.length > 0 && SmartVizX.Settings.showDebugPath)    {
            if (debugPathFollower == null || debugPathFollower == undefined)  {
                debugPathFollower = new SmartVizX.PathFollower();
                debugPathFollower.setEnabled(true);
            }

            if (tempFollowNode == null) {
                tempFollowNode = new SmartVizX.SceneNode();
                tempFollowNode.setEnabled(true);
            }

            tempFollowNode.setWorldPositionOrientation(allPaths[0].getNode(0).getWorldPosition());
            debugPathFollower.startFollowing(allPaths[0], {followNode:tempFollowNode, setToInitialPosOrt:false, reverse:false});
            debugPathFollower.setDebugFollowerVisible(true);
        }

        if (floorScene) {
            var allApartmentScenes = SmartVizX.Utils.getImmediateChildScenesOfType(floorScene, SmartVizX.ApplicationSceneData.SceneTypes.ST_Apartment);
            if (allApartmentScenes)  {
                var apartmentCount = allApartmentScenes.length;
                for (var i = 0; i < apartmentCount; i++)    {
                    if (allApartmentScenes[i] != apartmentScene)    {
                        allApartmentScenes[i].setPhysicsEnabled(false, true);
                        allApartmentScenes[i].setVisible(true);
                    }
                }
            }
        }

        application.getViVizUI().setUIType(SmartVizX.ViViZUI_TYPE.ApartmentViewStateUI);
        application.getViVizUI().addOnEvent('onCameraTurnLeft', onNext);
        application.getViVizUI().addOnEvent('onCameraTurnRight', onPrevious);
        application.getViVizUI().addOnEvent('onBack', onBack);
        application.getViVizUI().addOnEvent('onToggleFurniture', onToggleFurniture);
        application.getViVizUI().addOnEvent('onStartTour', onStartTour);

        application.getViVizUI().addOnEvent('onFadedToBlack', onFadedToBlack);

        application.getMap().setMapData(apartmentScene);
        application.getMap().setEnabled(true);
        application.getMap().setBuildingMapVisible(true);
        application.getMap().addOnEvent('onRoomSelected', onRoomSelected);
        application.getMap().addOnEvent('onHighlightRoom', onHighlightRoom);
    }

    scope.canStartStateInternal = function(stateData)    {
        if (stateData && stateData.scene && stateData.scene instanceof SmartVizX.Scene)   {
            var camData = SmartVizX.Utils.getSceneNodeFromSceneData(stateData.scene, 'Cameras/Camera');
            if (camData && camData.length > 0)
                return true;
        }
        return false;
    }

    scope.exitStateInternal = function(nextState) {
        inputHandler.removeOnEvent(onTouchUp);
        inputHandler.removeOnEvent(onPointerMove);
        inputHandler.removeOnEvent(onNext);
        inputHandler.removeOnEvent(onPrevious);
        inputHandler.removeOnEvent(onBack);
        inputHandler.removeOnEvent(enableSceneMode);
        inputHandler.removeOnEvent(onStartTour);
        if (nextState instanceof SmartVizX.FloorViewState)   {
            apartmentScene.setPhysicsEnabled(true, false);
        }
        var camController = application.getViViZCameraController();
        if (camController)  {
            camController.removeOnEvent(onTargetReached);
        }

        if (debugPathFollower)  {
            debugPathFollower.setDebugFollowerVisible(false);
        }

        SmartVizX.Utils.disposeAllPath(allPaths);
        allPaths = null;

        application.getViVizUI().removeOnEvent(onPrevious);
        application.getViVizUI().removeOnEvent(onNext);
        application.getViVizUI().removeOnEvent(onBack);
        application.getViVizUI().removeOnEvent(onToggleFurniture);
        application.getViVizUI().removeOnEvent(onStartTour);

        application.getViVizUI().removeOnEvent(onFadedToBlack);

        application.getMap().removeOnEvent(onRoomSelected);
        application.getMap().removeOnEvent(onHighlightRoom);

        application.getMap().setEnabled(false);
        application.getMap().setBuildingMapVisible(false);
    }

    scope.getCurrentSceneInternal = function()  {
        return apartmentScene;
    }

    scope.updateInternal = function(delta_time) {
        if (allPaths)   {
            var count = allPaths.length;
            for (var i = 0; i < count; i++) {
                allPaths[i].update(delta_time);
            }
        }

        if (debugPathFollower)   {
            debugPathFollower.update(delta_time);
        }
    }
}

SmartVizX.ApartmentViewState.prototype = Object.create( SmartVizX.State.prototype );
SmartVizX.ApartmentViewState.prototype.constructor = SmartVizX.ApartmentViewState;

SmartVizX.ApartmentViewState.prototype.enterState = function(prvState, data)    {
    this.enterStateInternal(prvState, data);
}

SmartVizX.ApartmentViewState.prototype.canStartState = function(stateData)  {
    return this.canStartStateInternal(stateData);
}


SmartVizX.ApartmentViewState.prototype.exitState = function(nextState)  {
    this.exitStateInternal(nextState);
}

SmartVizX.ApartmentViewState.prototype.update = function(delta_time)  {
    this.updateInternal(delta_time);
}

SmartVizX.ApartmentViewState.prototype.getCurrentScene = function()  {
    return this.getCurrentSceneInternal();
}
