'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.BuildingViewState = function(application, inputHandler)   {
    SmartVizX.State.call(this, 'BuildingViewState');
    var inputHandler = inputHandler;
    var application = application;
    var buildingScene = null;
    var mouse = new THREE.Vector2();
    var allFloorScenes = [];
    var enableTouch = false;
    var lastMainScene = null;
    var backStateData = null;
    var cameraDataArr = null;
    var currCameraIndex = -1;
    var waitingToLoadStateData = null;

    var scope = this;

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

    function onTouchUp(touchData)   {
        if (!enableTouch || buildingScene == null || buildingScene == undefined)
            return;

        var selectedScene = SmartVizX.Utils.selectScene(application, touchData);
        var chngSceneData = {scene:selectedScene, backStateData:{state:scope.getName(), scene:buildingScene}};
        if (selectedScene && SmartVizX.Utils.isSceneType(selectedScene, SmartVizX.ApplicationSceneData.SceneTypes.ST_Floor)
                && scope.canChangeState('FloorViewState', chngSceneData))  {

            function changeToFloorViewState(currScene)   {

                var count = allFloorScenes.length;
                var sceneIndex = allFloorScenes.indexOf(selectedScene);
                for (var i = 0; i < count; i++) {
                    var selection = SmartVizX.Utils.getImmediateChildScenesOfType(allFloorScenes[i], SmartVizX.ApplicationSceneData.SceneTypes.ST_FloorSelection);
                    if (selection && selection.length > 0)  {
                        selection[0].setVisible(false, true);
                    }
                    if (i > sceneIndex) {
                        allFloorScenes[i].setVisible(false);
                    }
                }

                currScene.setPhysicsEnabled(false, true);

                var allFloors = buildingScene.getAllChildScenes();
                if (allFloors)   {
                    var count = allFloors.length;
                    for (var i = 0; i < count; i++) {
                        if (allFloors[i] != currScene)   {
                            allFloors[i].setPhysicsEnabled(false, true);
                        }
                    }
                }

                application.getProject().prioritizeLoading(currScene);

                scope.changeState('FloorViewState', chngSceneData);
                waitingToLoadStateData = null;
            }

            var sceneTypesToCheck = [SmartVizX.ApplicationSceneData.SceneTypes.ST_Apartment, SmartVizX.ApplicationSceneData.SceneTypes.ST_ApartmentSelection
                            , SmartVizX.ApplicationSceneData.SceneTypes.ST_FurnishedInnerShell, SmartVizX.ApplicationSceneData.SceneTypes.ST_UnFurnishedInnerShell
                        /*, SmartVizX.ApplicationSceneData.SceneTypes.ST_Furniture*/];

            var allTypesLoaded = true;
            for (var i = 0; i < sceneTypesToCheck.length; i++) {
                if (SmartVizX.Utils.isChildSceneTypeLoaded(selectedScene, sceneTypesToCheck[i]) === false)   {
                    allTypesLoaded = false;
                    break;
                }
            }

            if (allTypesLoaded)  {
                changeToFloorViewState(selectedScene);
            }
            else {
                application.getViVizUI().setLoadingVisible(true);
                application.getProject().prioritizeLoading(selectedScene, [SmartVizX.ApplicationSceneData.SceneTypes.ST_Furniture]);
                waitingToLoadStateData = {loadingCheckScene:selectedScene, sceneTypes:sceneTypesToCheck, changeStateFun:changeToFloorViewState};
            }
        }
    }

    function onTargetReached(data)  {
        enableTouch = true;
    }

    function onPointerMove(touchData) {
        if (!enableTouch || buildingScene == null || buildingScene == undefined)
            return;

        var selectedScene = SmartVizX.Utils.selectScene(application, touchData);

        if (selectedScene)  {
            var sceneIndex = allFloorScenes.indexOf(selectedScene);
            if (sceneIndex >= 0)    {
                var count = allFloorScenes.length;
                for (var i = 0; i < count; i++) {
                    if (i == sceneIndex)    {
                        var selection = SmartVizX.Utils.getImmediateChildScenesOfType(allFloorScenes[i], SmartVizX.ApplicationSceneData.SceneTypes.ST_FloorSelection);
                        if (selection && selection.length > 0)  {
                            selection[0].setVisible(true, true);
                        }

                    }
                    else {
                        var selection = SmartVizX.Utils.getImmediateChildScenesOfType(allFloorScenes[i], SmartVizX.ApplicationSceneData.SceneTypes.ST_FloorSelection);
                        if (selection && selection.length > 0)  {
                            selection[0].setVisible(false, true);
                        }
                    }
                }

                application.getViVizUI().setInfoText(selectedScene.getDisplayText());
            }
        }
        else {
            var count = allFloorScenes.length;
            for (var i = 0; i < count; i++) {
                var selection = SmartVizX.Utils.getImmediateChildScenesOfType(allFloorScenes[i], SmartVizX.ApplicationSceneData.SceneTypes.ST_FloorSelection);
                if (selection && selection.length > 0)  {
                    selection[0].setVisible(false, true);
                }
            }
        }
    }

    function onBack(data)   {
        if (!enableTouch)
            return;

        removeEvents();
        enableTouch = false;
        if (SmartVizX.Utils.isValidBackStateData(backStateData))    {
            scope.changeState(backStateData.state, backStateData);
        }
    }

    scope.enterStateInternal = function(prvState, data) {
        if (prvState && prvState instanceof SmartVizX.MainViewState)  {
            lastMainScene = prvState.getCurrentScene();
        }

        inputHandler.addOnEvent('onTouchUp', onTouchUp);
        inputHandler.addOnEvent('onPointerMove', onPointerMove);
        inputHandler.addOnEvent('onBack', onBack);
        inputHandler.addOnEvent('onNext', onNext);
        inputHandler.addOnEvent('onPrevious', onPrevious);

        var camController = application.getViViZCameraController();
        if (camController)  {
            camController.addOnEvent('onTargetReached', onTargetReached);
            camController.addOnEvent('onTargetAlmostReached', onTargetReached);
        }

        buildingScene = data.scene;
        if (SmartVizX.Utils.isValidBackStateData(data.backStateData))    {
            backStateData = data.backStateData;
        }

        enableTouch = false;
        allFloorScenes = [];

        var allChildScens = buildingScene.getAllChildScenes();
        if (allChildScens)  {
            for (var i = 0; i < allChildScens.length; i++)  {
                if (allChildScens[i])   {
                    allChildScens[i].setPhysicsEnabled(true)
                    if (SmartVizX.Utils.isSceneType(allChildScens[i], SmartVizX.ApplicationSceneData.SceneTypes.ST_Floor)
                        || SmartVizX.Utils.isSceneType(allChildScens[i], SmartVizX.ApplicationSceneData.SceneTypes.ST_Roof)
                        || SmartVizX.Utils.isSceneType(allChildScens[i], SmartVizX.ApplicationSceneData.SceneTypes.ST_NonSelectableFloor))  {
                        allFloorScenes.push(allChildScens[i]);
                        allChildScens[i].setVisible(true);
                        var selection = SmartVizX.Utils.getImmediateChildScenesOfType(allChildScens[i], SmartVizX.ApplicationSceneData.SceneTypes.ST_FloorSelection);
                        if (selection && selection.length > 0)  {
                            selection[0].setVisible(false, true);
                        }

                        var apartment = SmartVizX.Utils.getImmediateChildScenesOfType(allChildScens[i], SmartVizX.ApplicationSceneData.SceneTypes.ST_Apartment);
                        if (apartment && apartment.length > 0)  {
                            var apCount = apartment.length;
                            for (var a = 0; a < apCount; a++)   {
                                apartment[a].setVisible(false);
                            }
                        }
                    }
                }
            }
        }

        cameraDataArr = SmartVizX.Utils.getSceneNodeFromSceneData(buildingScene, 'Cameras/Camera');
        if (cameraDataArr && cameraDataArr.length > 0)  {
            var camController = application.getViViZCameraController();
            var result = SmartVizX.Utils.switchView(camController, cameraDataArr, currCameraIndex, true);
            if (result.result)   {
                enableTouch = false;
                currCameraIndex = result.newCameraIndex
            }
        }

        application.getViVizUI().setUIType(SmartVizX.ViViZUI_TYPE.BuildingViewStateUI);
        application.getViVizUI().addOnEvent('onCameraTurnLeft', onNext);
        application.getViVizUI().addOnEvent('onCameraTurnRight', onPrevious);
        application.getViVizUI().addOnEvent('onBack', onBack);
        application.getViVizUI().addOnEvent('onStopLoading', onStopLoading);
    }

    function onStopLoading(data)    {
        waitingToLoadStateData = null;
    }

    scope.exitStateInternal = function(nextState) {
        removeEvents();
        if (nextState && nextState instanceof SmartVizX.MainViewState)  {
            var count = allFloorScenes.length;
            for (var i = 0; i < count; i++) {
                allFloorScenes[i].setVisible(true);
                allFloorScenes[i].setPhysicsEnabled(false);
            }
        }

        application.getViVizUI().removeOnEvent(onPrevious);
        application.getViVizUI().removeOnEvent(onNext);
        application.getViVizUI().removeOnEvent(onBack);
        application.getViVizUI().removeOnEvent(onStopLoading);
    }

    scope.getCurrentSceneInternal = function()  {
        return buildingScene;
    }

    scope.updateInternal = function()   {
        if (waitingToLoadStateData != null || waitingToLoadStateData != undefined)  {
            var allScenesLoaded = true;
            var loadingCheckScene = waitingToLoadStateData['loadingCheckScene'];
            if (loadingCheckScene)  {
                var scnTypes = waitingToLoadStateData['sceneTypes'];
                if (scnTypes)   {
                    var count = scnTypes.length;
                    for (var i = 0; i < count; i++) {
                        if (SmartVizX.Utils.isChildSceneTypeLoaded(loadingCheckScene, scnTypes[i]) == false)  {
                            allScenesLoaded = false;
                            break;
                        }
                    }
                }
                if (allScenesLoaded)  {
                    application.getViVizUI().setLoadingVisible(false);

                    if (waitingToLoadStateData['changeStateFun'])   {
                        (waitingToLoadStateData['changeStateFun'])(loadingCheckScene);
                    }
                    waitingToLoadStateData = null;
                }
            }
        }
    }

    function removeEvents() {
        inputHandler.removeOnEvent(onTouchUp);
        inputHandler.removeOnEvent(onPointerMove);
        inputHandler.removeOnEvent(onBack);
        inputHandler.removeOnEvent(onNext);
        inputHandler.removeOnEvent(onPrevious);
        var camController = application.getViViZCameraController();
        if (camController)  {
            camController.removeOnEvent(onTargetReached);
        }
    }
}

SmartVizX.BuildingViewState.prototype = Object.create( SmartVizX.State.prototype );
SmartVizX.BuildingViewState.prototype.constructor = SmartVizX.BuildingViewState;

SmartVizX.BuildingViewState.prototype.enterState = function(prvState, data)    {
    this.enterStateInternal(prvState, data);
}

SmartVizX.BuildingViewState.prototype.exitState = function(nextState)  {
    this.exitStateInternal(nextState);
}

SmartVizX.BuildingViewState.prototype.update = function(delta_time)  {
    this.updateInternal(delta_time);
}

SmartVizX.BuildingViewState.prototype.getCurrentScene = function()  {
    return this.getCurrentSceneInternal();
}
