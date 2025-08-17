'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.MainViewState = function(application, inputHandler)   {
    SmartVizX.State.call(this, 'MainViewState');
    var inputHandler = inputHandler;
    var application = application;
    var mainScene = null;
    var enableTouch = false;
    var mouse = new THREE.Vector2();

    var cameraDataArr = null;
    var currCameraIndex = -1;

    var aerialViewCamData = null;

    var aerialView = false;

    var currSceneNode = null;
    var allPaths = null;

    var scope = this;

    function onAerialView(data)   {
        if (aerialViewCamData && aerialView == false)  {
            var camController = application.getViViZCameraController();
            if (camController instanceof SmartVizX.ViViZCameraController)   {
                var sceneNode = aerialViewCamData['sceneNode'];
                var ort = SmartVizX.Utils.getCameraRotationFromSceneNode(sceneNode);
                camController.moveToPositionOrientation(sceneNode.getWorldPosition(), ort);
                aerialView = true;
                enableTouch = false;
            }
        }
    }

    function onGoHome(data)   {
        if (aerialView)   {
            currCameraIndex = -1;
            currSceneNode = null;
            if (cameraDataArr && cameraDataArr.length > 0)  {
                var camController = application.getViViZCameraController();
                var result = SmartVizX.Utils.switchView(camController, cameraDataArr, currCameraIndex, true, currSceneNode, allPaths);
                if (result.result)   {
                    enableTouch = false;
                    aerialView = false;
                    currSceneNode = result.currSceneNode;
                    currCameraIndex = result.newCameraIndex
                }
            }
        }
    }

    function onNext(data)   {
        if (!enableTouch || aerialView)
            return;

        //(camController, cameraDataArr, currCameraIndex, nextOrPrv)
        var camController = application.getViViZCameraController();
        var result = SmartVizX.Utils.switchView(camController, cameraDataArr, currCameraIndex, true, currSceneNode, allPaths);
        if (result.result)   {
            enableTouch = false;
            currSceneNode = result.currSceneNode;
            currCameraIndex = result.newCameraIndex
        }
    }

    function onPrevious(data)   {
        if (!enableTouch || aerialView)
            return;

        var camController = application.getViViZCameraController();
        var result = SmartVizX.Utils.switchView(camController, cameraDataArr, currCameraIndex, false, currSceneNode, allPaths);
        if (result.result)   {
            enableTouch = false;
            currSceneNode = result.currSceneNode;
            currCameraIndex = result.newCameraIndex
        }
    }

    function onTouchUp(touchData)   {
        if (enableTouch && mainScene)    {
            var sceneSelected = SmartVizX.Utils.selectScene(application, touchData);
            if (sceneSelected)  {
                var sceneName = sceneSelected.getSceneName();
                if (SmartVizX.Utils.isSceneType(sceneSelected, SmartVizX.ApplicationSceneData.SceneTypes.ST_Building))  {
                    sceneSelected.setPhysicsEnabled(false, false);
                    var allBuildings = SmartVizX.Utils.getImmediateChildScenesOfType(mainScene, SmartVizX.ApplicationSceneData.SceneTypes.ST_Building);
                    if (allBuildings)   {
                        var count = allBuildings.length;
                        for (var i = 0; i < count; i++) {
                            if (allBuildings[i] != sceneSelected)   {
                                allBuildings[i].setPhysicsEnabled(false, true);
                            }
                        }
                    }
                    application.getProject().prioritizeLoading(sceneSelected, [SmartVizX.ApplicationSceneData.SceneTypes.ST_Furniture]);
                    var chngData = {scene:sceneSelected, backStateData:{state:scope.getName(), scene:mainScene} };
                    scope.changeState('BuildingViewState', chngData);
                }
            }
        }
    }

    function onTargetReached(data)  {
        enableTouch = true;
    }

    function onPointerMove(touchData) {
        if (!enableTouch || mainScene == null || mainScene == undefined)
            return;

        var selectedScene = SmartVizX.Utils.selectScene(application, touchData);

        if (selectedScene && SmartVizX.Utils.isSceneType(selectedScene, SmartVizX.ApplicationSceneData.SceneTypes.ST_Building))   {
            application.getViVizUI().setInfoText(selectedScene.getDisplayText());
        }
    }

    scope.enterStateInternal = function(prvState, data)  {
        inputHandler.addOnEvent('onTouchUp', onTouchUp);
        inputHandler.addOnEvent('onPointerMove', onPointerMove);
        inputHandler.addOnEvent('onNext', onNext);
        inputHandler.addOnEvent('onPrevious', onPrevious);
        inputHandler.addOnEvent('onAerialView', onAerialView);
        inputHandler.addOnEvent('onGoHome', onGoHome);
        var camController = application.getViViZCameraController();
        if (camController)  {
            camController.addOnEvent('onTargetReached', onTargetReached);
            camController.addOnEvent('onTargetAlmostReached', onTargetReached);
        }

        mainScene = data.scene;
        enableTouch = false;
        currCameraIndex = -1;
        aerialView = true;
        cameraDataArr = SmartVizX.Utils.getSceneNodeFromSceneData(mainScene, 'Cameras/Camera');
        allPaths = SmartVizX.Utils.getAllPathsDatasForScene(mainScene);
        if (allPaths == null || allPaths == undefined)
            allPaths = [];

        SmartVizX.Utils.setAllPathDebugVisible(allPaths, true);

        onGoHome(null);

        var allChildScens = mainScene.getAllChildScenes();
        if (allChildScens)  {
            for (var i = 0; i < allChildScens.length; i++)  {
                if (allChildScens[i])   {
                    allChildScens[i].setPhysicsEnabled(false, true);
                    allChildScens[i].setPhysicsEnabled(true, false);

                    var floors = allChildScens[i].getAllChildScenes();
                    if (floors)  {
                        for (var f = 0; f < floors.length; f++) {
                            var selection = SmartVizX.Utils.getImmediateChildScenesOfType(floors[f], SmartVizX.ApplicationSceneData.SceneTypes.ST_FloorSelection);
                            if (selection && selection.length > 0)  {
                                selection[0].setVisible(false, true);
                            }

                            var apartments = floors[i].getAllChildScenes();
                            if (apartments && apartments.length > 0) {
                                var apCount = apartments.length;
                                for (var a = 0; a < apCount; a++)   {
                                    apartments[a].setVisible(false);
                                }
                            }
                        }
                    }
                }
            }
        }

        var arielViewDataArr = SmartVizX.Utils.getSceneNodeFromSceneData(mainScene, 'AerialView');
        if (arielViewDataArr && arielViewDataArr.length > 0)
            aerialViewCamData = arielViewDataArr[0];

        application.getViVizUI().setUIType(SmartVizX.ViViZUI_TYPE.MainViewStateUI);
        application.getViVizUI().addOnEvent('onNext', onNext);
        application.getViVizUI().addOnEvent('onPrevious', onPrevious);
        application.getViVizUI().addOnEvent('onAerialView', onAerialView);
        application.getViVizUI().addOnEvent('onGoHome', onGoHome);
    }

    scope.exitStateInternal = function(nextState)   {
        inputHandler.removeOnEvent(onTouchUp);
        inputHandler.removeOnEvent(onPointerMove);
        inputHandler.removeOnEvent(onNext);
        inputHandler.removeOnEvent(onPrevious);
        inputHandler.removeOnEvent(onAerialView);
        inputHandler.removeOnEvent(onGoHome);
        var camController = application.getViViZCameraController();
        if (camController)  {
            camController.removeOnEvent(onTargetReached);
        }

        application.getViVizUI().removeOnEvent(onNext);
        application.getViVizUI().removeOnEvent(onPrevious);
        application.getViVizUI().removeOnEvent(onAerialView);
        application.getViVizUI().removeOnEvent(onGoHome);

        SmartVizX.Utils.disposeAllPath(allPaths);
        allPaths = null;
    }

    scope.getCurrentSceneInternal = function()  {
        return mainScene;
    }
}

SmartVizX.MainViewState.prototype = Object.create( SmartVizX.State.prototype );
SmartVizX.MainViewState.prototype.constructor = SmartVizX.MainViewState;

SmartVizX.MainViewState.prototype.enterState = function(prvState, data)    {
    this.enterStateInternal(prvState, data);
}

SmartVizX.MainViewState.prototype.exitState = function(nextState)  {
    this.exitStateInternal(nextState);
}

SmartVizX.MainViewState.prototype.update = function(delta_time)  {

}

SmartVizX.MainViewState.prototype.getCurrentScene = function()  {
    return this.getCurrentSceneInternal();
}
