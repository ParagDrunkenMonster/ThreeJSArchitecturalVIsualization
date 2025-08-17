'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.DebugMeshPool = function(threeScene)   {
    var debugMeshList = [];
    var threeScene = threeScene;

    this.addDebugMesh = function(mesh) {
        debugMeshList.push(mesh);
        threeScene.add(mesh);
    }

    this.removeDebugMesh = function(mesh)   {
        var index = debugMeshList.indexOf(mesh);
        if (index >= 0) {
            debugMeshList.splice(index, 1);
            threeScene.remove(mesh);
        }
    }
}
