'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.BalconyViewState = function(application, inputHandler)   {
    SmartVizX.State.call(this, 'BalconyViewState');
    var inputHandler = inputHandler;
    var application = application;
    var balconyScene = null;
    var enableTouch = false;
    var cameraDataArr = null;
    var currCameraIndex = -1;
    var backStateData = null;

    var scope = this;

    function onTouchUp(touchData)   {
        if (!enableTouch || balconyScene == null || balconyScene == undefined)
            return;
    }

    function onTargetReached(data)  {
        enableTouch = true;
    }

    function onPointerMove(touchData) {

        if (!enableTouch || balconyScene == null || balconyScene == undefined)
            return;
    }

    function onBack(data)   {
        if (!enableTouch)
            return;

        if (SmartVizX.Utils.isValidBackStateData(backStateData))    {
            application.getViVizUI().fadeToBlack();
        }
    }

    function goToWalkthroughState(data) {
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

        balconyScene = data.scene;
        if (SmartVizX.Utils.isValidBackStateData(data.backStateData))    {
            backStateData = data.backStateData;
        }

        enableTouch = false;
        currCameraIndex = -1;

        cameraDataArr = SmartVizX.Utils.getSceneNodeFromSceneData(balconyScene, 'Cameras/Camera');
        var camController = application.getViViZCameraController();
        var result = SmartVizX.Utils.switchView(camController, cameraDataArr, currCameraIndex, onTargetReached, true);
        if (result.result)   {
            enableTouch = false;
            currCameraIndex = result.newCameraIndex
            var cameraData = cameraDataArr[currCameraIndex];
            var sceneNode = cameraData['sceneNode'];
            var ort = SmartVizX.Utils.getCameraRotationFromSceneNode(sceneNode);
            camController.setPositionOrientation(sceneNode.getWorldPosition(), ort);
        }

        application.getViVizUI().setUIType(SmartVizX.ViViZUI_TYPE.BalconyViewStateUI);
        application.getViVizUI().addOnEvent('onBack', onBack);
        application.getViVizUI().addOnEvent('onNext', onNext);
        application.getViVizUI().addOnEvent('onPrevious', onPrevious);

        application.getViVizUI().addOnEvent('onFadedToBlack', goToWalkthroughState);
    }

    scope.canStartStateInternal = function(stateData)    {
        if (stateData && stateData.scene instanceof SmartVizX.Scene && SmartVizX.Utils.isSceneType (stateData.scene, SmartVizX.ApplicationSceneData.SceneTypes.ST_Balcony))   {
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

        var camController = application.getViViZCameraController();
        if (camController)  {
            camController.removeOnEvent(onTargetReached);
        }

        application.getViVizUI().removeOnEvent(onBack);
        application.getViVizUI().removeOnEvent(onNext);
        application.getViVizUI().removeOnEvent(onPrevious);

        application.getViVizUI().removeOnEvent(goToWalkthroughState);
    }

    scope.getCurrentSceneInternal = function()  {
        return balconyScene;
    }
}

SmartVizX.BalconyViewState.prototype = Object.create( SmartVizX.State.prototype );
SmartVizX.BalconyViewState.prototype.constructor = SmartVizX.BalconyViewState;

SmartVizX.BalconyViewState.prototype.enterState = function(prvState, data)    {
    this.enterStateInternal(prvState, data);
}

SmartVizX.BalconyViewState.prototype.canStartState = function(stateData)  {
    return this.canStartStateInternal(stateData);
}


SmartVizX.BalconyViewState.prototype.exitState = function(nextState)  {
    this.exitStateInternal(nextState);
}

SmartVizX.BalconyViewState.prototype.update = function(delta_time)  {

}

SmartVizX.BalconyViewState.prototype.getCurrentScene = function()  {
    return this.getCurrentSceneInternal();
}
