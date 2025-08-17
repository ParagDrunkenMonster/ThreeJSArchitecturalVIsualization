'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

(function() {

    var tempVec1 = new THREE.Vector3();
    var tempQuat1 = new THREE.Quaternion();

    SmartVizX.FreeApartmentWalkState = function(application, inputHandler)   {
        SmartVizX.State.call(this, 'FreeApartmentWalkState');
        var inputHandler = inputHandler;
        var application = application;
        var apartmentScene = null;
        var enableTouch = false;
        var balconyScene = null;
        var backStateData = null;
        var back = false;
        var originalOutsideVisibility = null;

        var currSceneMode = -1;
        var furnishedUnFurnishedScenes = [null, null];// 0 == furnished, 1 == unfurnished

        var scope = this;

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
                    backStateData['currFurnitureSceneMode'] = currSceneMode;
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
            if (SmartVizX.Utils.isValidBackStateData(backStateData))    {
                back = true;
                application.getViVizUI().fadeToBlack();
            }
        }

        function onNext(data)   {
            if (!enableTouch)
                return;
        }

        function onPrevious(data)   {
            if (!enableTouch)
                return;
        }

        function showBalcony(data)  {
            var scnData = {scene:balconyScene, backStateData:{state:scope.getName(), scene:apartmentScene, currFurnitureSceneMode:currSceneMode, originalOutsideVisibility:originalOutsideVisibility}};
            if (scope.canChangeState('BalconyViewState', scnData)) {
                back = false;
                application.getViVizUI().fadeToBlack();
            }
        }

        function goToStateOnFadeToBlack(data) {
            if (back)   {
                if (SmartVizX.Utils.isValidBackStateData(backStateData))    {
                    scope.changeState(backStateData.state, backStateData);
                }
            }
            else {
                var scnData = {scene:balconyScene, backStateData:{state:scope.getName(), scene:apartmentScene, currFurnitureSceneMode:currSceneMode, originalOutsideVisibility:originalOutsideVisibility}};
                if (scope.canChangeState('BalconyViewState', scnData)) {
                    scope.changeState('BalconyViewState', scnData);
                }
            }
        }

        function onRoomSelected(data)   {
            if (data && data.vantagePoint)  {
                var charController = application.getCharacterController();

                if (data.vantagePoint)  {
                    tempQuat1.copy(data.vantagePoint.getWorldOrientation());
                    var groundPos = data.vantagePoint.getWorldPosition();//SmartVizX.Utils.getGroundPosition(application, data.vantagePoint.getWorldPosition());

                    charController.setHeadPosition(groundPos);
                    charController.setOrientation(tempQuat1);
                }
            }
        }

        function onHighlightRoom(data)  {

        }

        scope.enterStateInternal = function(prvState, data) {

            inputHandler.addOnEvent('onTouchUp', onTouchUp);
            inputHandler.addOnEvent('onPointerMove', onPointerMove);
            inputHandler.addOnEvent('onNext', onNext);
            inputHandler.addOnEvent('onPrevious', onPrevious);
            inputHandler.addOnEvent('onBack', onBack);
            inputHandler.addOnEvent('enableSceneMode', enableSceneMode);
            inputHandler.addOnEvent('showBalcony', showBalcony);

            var camController = application.getViViZCameraController();
            if (camController)  {
                camController.addOnEvent('onTargetReached', onTargetReached);
                camController.addOnEvent('onTargetAlmostReached', onTargetReached);
            }

            apartmentScene = data.scene;
            if (SmartVizX.Utils.isValidBackStateData(data.backStateData))    {
                backStateData = data.backStateData;
                originalOutsideVisibility = data.backStateData.originalOutsideVisibility;
            }

            if (originalOutsideVisibility == undefined || originalOutsideVisibility == null) {
                originalOutsideVisibility = data.originalOutsideVisibility;
            }

            if (originalOutsideVisibility == undefined || originalOutsideVisibility == null)    {
                originalOutsideVisibility = SmartVizX.Utils.hideEvetythingApartFromThis(application, apartmentScene);
            }

            enableTouch = false;
            currSceneMode = -1;

            var allBalconyScene = SmartVizX.Utils.getImmediateChildScenesOfType(apartmentScene, SmartVizX.ApplicationSceneData.SceneTypes.ST_Balcony);
            if (allBalconyScene && allBalconyScene.length > 0)  {
                balconyScene = allBalconyScene[0];
            }

            application.getViVizUI().setUIType(SmartVizX.ViViZUI_TYPE.FreeApartmentWalkStateUI);
            application.getViVizUI().addOnEvent('onBack', onBack);
            application.getViVizUI().addOnEvent('onShowBalconyView', showBalcony);
            application.getViVizUI().addOnEvent('onToggleFurniture', onToggleFurniture);
            application.getViVizUI().addOnEvent('onFadedToBlack', goToStateOnFadeToBlack);

            apartmentScene.setPhysicsEnabledOnlyToChildNodes(true);
            apartmentScene.update(0.0);

            var charController = application.getCharacterController();

            if (backStateData && backStateData.pathFollowerData && backStateData.pathFollowerData.currPosition || data.vantagePoint)  {
                var pos = data.vantagePoint?data.vantagePoint.getWorldPosition() : backStateData.pathFollowerData.currPosition;
                tempQuat1.set(0.0, 0.0, 0.0, 1.0);

                if (data.vantagePoint)  {
                    tempQuat1.copy(data.vantagePoint.getWorldOrientation());
                }
                else if (backStateData.pathFollowerData.currOrientation) {
                    tempQuat1.copy(backStateData.pathFollowerData.currOrientation);
                }

                var groundPos = SmartVizX.Utils.getGroundPosition(application, pos);

                charController.setPosition(groundPos);
                charController.setOrientation(tempQuat1);
                charController.updateMatrixWorld(true);
            }
            charController.setEnabled(true);
            camController.cameraAttachToNode(charController.getCameraAttachNode());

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

            application.getMap().setMapData(apartmentScene);
            application.getMap().setEnabled(true);
            application.getMap().setBuildingMapVisible(false);
            application.getMap().addOnEvent('onRoomSelected', onRoomSelected);
            application.getMap().addOnEvent('onHighlightRoom', onHighlightRoom);

            application.setLightEnabled(false);
            application.setSkyEnabled(false);
        }

        scope.canStartStateInternal = function(stateData)    {
            if (stateData && stateData.scene instanceof SmartVizX.Scene)   {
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
            inputHandler.removeOnEvent(showBalcony);
            var camController = application.getViViZCameraController();
            if (camController)  {
                camController.removeOnEvent(onTargetReached);
            }

            balconyScene = null;

            application.getViVizUI().removeOnEvent(onBack);
            application.getViVizUI().removeOnEvent(showBalcony);
            application.getViVizUI().removeOnEvent(goToStateOnFadeToBlack);
            application.getViVizUI().removeOnEvent(onToggleFurniture);
            apartmentScene.setPhysicsEnabledOnlyToChildNodes(false);

            var charController = application.getCharacterController();
            charController.setEnabled(false);

            application.getMap().removeOnEvent(onRoomSelected);
            application.getMap().removeOnEvent(onHighlightRoom);
            application.getMap().setEnabled(false);
            application.getMap().setBuildingMapVisible(false);

            if (originalOutsideVisibility && originalOutsideVisibility.length > 0 && nextState.name == 'ApartmentViewState')    {
                var count = originalOutsideVisibility.length;
                for (var i = 0 ; i < count; i ++)   {
                    originalOutsideVisibility[i].scene.setVisible(originalOutsideVisibility[i].visible);
                }
            }

            originalOutsideVisibility = undefined;
            application.setLightEnabled(true);
            application.setSkyEnabled(true);
        }

        scope.getCurrentSceneInternal = function()  {
            return apartmentScene;
        }

        scope.updateInternal = function(delta_time) {

        }
    }

    SmartVizX.FreeApartmentWalkState.prototype = Object.create( SmartVizX.State.prototype );
    SmartVizX.FreeApartmentWalkState.prototype.constructor = SmartVizX.FreeApartmentWalkState;

    SmartVizX.FreeApartmentWalkState.prototype.enterState = function(prvState, data)    {
        this.enterStateInternal(prvState, data);
    }

    SmartVizX.FreeApartmentWalkState.prototype.canStartState = function(stateData)  {
        return this.canStartStateInternal(stateData);
    }


    SmartVizX.FreeApartmentWalkState.prototype.exitState = function(nextState)  {
        this.exitStateInternal(nextState);
    }

    SmartVizX.FreeApartmentWalkState.prototype.update = function(delta_time)  {
        this.updateInternal(delta_time);
    }

    SmartVizX.FreeApartmentWalkState.prototype.getCurrentScene = function()  {
        return this.getCurrentSceneInternal();
    }
})();
