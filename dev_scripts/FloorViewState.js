'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.FloorViewState = function(application, inputHandler)   {
    SmartVizX.State.call(this, 'FloorViewState');
    var inputHandler = inputHandler;
    var application = application;
    var floorScene = null;
    var mouse = new THREE.Vector2();
    var enableTouch = false;
    var cameraDataArr = null;
    var currCameraIndex = -1;
    var allApartmentScenes = [];
    var sceneSelection = [];
    var backStateData = null;

    var scope = this;

    function onTouchUp(touchData)   {
        if (!enableTouch || floorScene == null || floorScene == undefined)
            return;

        var selectedScene = SmartVizX.Utils.selectScene(application, touchData);
        var chngSceneData = {scene:selectedScene, parentScene:floorScene, backStateData:{state:scope.getName(), scene:floorScene}};
        if (selectedScene && SmartVizX.Utils.isSceneType(selectedScene, SmartVizX.ApplicationSceneData.SceneTypes.ST_Apartment)
                && scope.canChangeState('ApartmentViewState', chngSceneData))  {

            var apartmentCount = allApartmentScenes.length;
            for (var i = 0; i < apartmentCount; i++)    {
                allApartmentScenes[i].setPhysicsEnabled(false, true);
                if (sceneSelection[i])
                    sceneSelection[i].setVisible(false);
            }

            application.getProject().prioritizeLoading(selectedScene);
            scope.changeState('ApartmentViewState', chngSceneData);
        }
    }

    function onTargetReached(data)  {
        enableTouch = true;
    }

    function onPointerMove(touchData) {

        if (!enableTouch || floorScene == null || floorScene == undefined)
            return;

        var selectedScene = SmartVizX.Utils.selectScene(application, touchData);
        if (selectedScene)  {
            //console.log('Selected Scene : ' + selectedScene.getSceneName());
            var sceneIndex = allApartmentScenes.indexOf(selectedScene);
            if (sceneIndex >= 0)    {
                if (sceneSelection[sceneIndex]) {
                    sceneSelection[sceneIndex].setVisible(true);
                }
                application.getViVizUI().setInfoText(selectedScene.getDisplayText());
            }
        }

        var count = sceneSelection.length;
        for (var i = 0; i < count; i++) {
            if (allApartmentScenes[i] != selectedScene) {
                if (sceneSelection[i])
                    sceneSelection[i].setVisible(false);
            }
        }
    }

    function onBack(data)   {
        if (!enableTouch)
            return;

        if (SmartVizX.Utils.isValidBackStateData(backStateData))    {
            if (allApartmentScenes)  {
                var apartmentCount = allApartmentScenes.length;
                for (var i = 0; i < apartmentCount; i++)  {
                    allApartmentScenes[i].setPhysicsEnabled(false);
                    allApartmentScenes[i].setVisible(false);
                }
            }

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

    scope.enterStateInternal = function(prvState, data) {
        inputHandler.addOnEvent('onTouchUp', onTouchUp);
        inputHandler.addOnEvent('onPointerMove', onPointerMove);
        inputHandler.addOnEvent('onNext', onNext);
        inputHandler.addOnEvent('onPrevious', onPrevious);
        inputHandler.addOnEvent('onBack', onBack);

        var camController = application.getViViZCameraController();
        if (camController)  {
            camController.addOnEvent('onTargetReached', onTargetReached);
            camController.addOnEvent('onTargetAlmostReached', onTargetReached);
        }

        floorScene = data.scene;
        if (SmartVizX.Utils.isValidBackStateData(data.backStateData))    {
            backStateData = data.backStateData;
        }
        enableTouch = false;
        currCameraIndex = -1;

        cameraDataArr = SmartVizX.Utils.getSceneNodeFromSceneData(floorScene, 'Cameras/Camera');
        var camController = application.getViViZCameraController();
        var result = SmartVizX.Utils.switchView(camController, cameraDataArr, currCameraIndex, onTargetReached, true);
        if (result.result)   {
            enableTouch = false;
            currCameraIndex = result.newCameraIndex
        }

        // -------
        allApartmentScenes = SmartVizX.Utils.getImmediateChildScenesOfType(floorScene, SmartVizX.ApplicationSceneData.SceneTypes.ST_Apartment);
        sceneSelection = [];

        if (allApartmentScenes)  {
            var apartmentCount = allApartmentScenes.length;
            for (var i = 0; i < apartmentCount; i++)  {
                allApartmentScenes[i].setPhysicsEnabled(true);
                allApartmentScenes[i].setVisible(true);
                var allSelections = SmartVizX.Utils.getImmediateChildScenesOfType(allApartmentScenes[i], SmartVizX.ApplicationSceneData.SceneTypes.ST_ApartmentSelection);
                if (allSelections && allSelections.length > 0)  {
                    sceneSelection.push(allSelections[0]);
                    allSelections[0].setVisible(false);
                }
                else {
                    sceneSelection.push(null);
                }
            }
        }

        application.getViVizUI().setUIType(SmartVizX.ViViZUI_TYPE.FloorViewStateUI);
        application.getViVizUI().addOnEvent('onCameraTurnLeft', onNext);
        application.getViVizUI().addOnEvent('onCameraTurnRight', onPrevious);
        application.getViVizUI().addOnEvent('onBack', onBack);
    }

    scope.canStartStateInternal = function(stateData)    {
        if (stateData && stateData.scene instanceof SmartVizX.Scene)   {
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
        if (nextState.isState('ApartmentViewState') == false)   {
            floorScene.setPhysicsEnabled(true, false);
        }
        var camController = application.getViViZCameraController();
        if (camController)  {
            camController.removeOnEvent(onTargetReached);
        }

        var count = sceneSelection.length;
        for (var i = 0; i < count; i++) {
            if (sceneSelection[i])
                sceneSelection[i].setVisible(false);
        }

        application.getViVizUI().removeOnEvent(onPrevious);
        application.getViVizUI().removeOnEvent(onNext);
        application.getViVizUI().removeOnEvent(onBack);
    }

    scope.getCurrentSceneInternal = function()  {
        return floorScene;
    }
}

SmartVizX.FloorViewState.prototype = Object.create( SmartVizX.State.prototype );
SmartVizX.FloorViewState.prototype.constructor = SmartVizX.FloorViewState;

SmartVizX.FloorViewState.prototype.enterState = function(prvState, data)    {
    this.enterStateInternal(prvState, data);
}

SmartVizX.FloorViewState.prototype.canStartState = function(stateData)  {
    return this.canStartStateInternal(stateData);
}


SmartVizX.FloorViewState.prototype.exitState = function(nextState)  {
    this.exitStateInternal(nextState);
}

SmartVizX.FloorViewState.prototype.update = function(delta_time)  {

}

SmartVizX.FloorViewState.prototype.getCurrentScene = function()  {
    return this.getCurrentSceneInternal();
}
