'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.MeshManager = function(archLoader)   {
    var loadingMeshList = {};
    var loadedMeshList = {};
    var archieveLoader = archLoader;

    this.loadMesh = function(meshFileNameURL, onLoaded, onFailed, userData, archieveURL, meshList, useBufferGeom) {

        var meshFileName = SmartVizX.Utils.getFileNameFromPath(meshFileNameURL);
        var loadedMesh = loadedMeshList[meshFileName];

        if (loadedMesh) {
            onLoaded(loadedMesh, meshFileName, userData);
            //console.log('Mesh already LOADED ...');
        }
        else {
            var loadingMeshData = loadingMeshList[meshFileName];
            var returnData = {onLoaded:onLoaded, onFailed:onFailed, userData:userData};
            if (loadingMeshData)    {
                loadingMeshData.returnData.push(returnData);
                //console.log('Mesh already loading ...');
            }
            else {
                var newMeshData = {};
                newMeshData.meshFileURL = meshFileNameURL;
                newMeshData.meshFileName = meshFileName;
                newMeshData.returnData = [];
                newMeshData.returnData.push(returnData);
                loadingMeshList[newMeshData.meshFileName] = newMeshData;

                var binaryLoader = new SmartVizX.BinaryLoader(meshFileNameURL, onMeshLoaded, onMeshLoadFailed, archieveLoader, archieveURL, meshList, this, useBufferGeom);
                binaryLoader.loadFile();

                //console.log("loading mesh.." + meshFileNameURL + ', ' + testMeshLoading[meshFileNameURL] + " total : " + Object.keys(meshList).length );
            }
        }


    }

    this.getMesh = function(meshName)   {
        var loadedMesh = loadedMeshList[meshName + '.sgb'];//simple implementation for new.. change it later
        if (loadedMesh) {
            return loadedMesh;
        }

        return null;
    }

    function onMeshLoaded(mesh, fileName)   {
        var meshData = loadingMeshList[fileName];
        if (meshData)  {
            loadedMeshList[fileName] = mesh;
            if (meshData.returnData) {
                for (var i = 0; i < meshData.returnData.length; i++) {
                    meshData.returnData[i].onLoaded(mesh, fileName, meshData.returnData[i].userData);
                }
            }
            loadingMeshList[fileName] = undefined;
            delete loadingMeshList[fileName];
        }
        else {
            console.log('Unknown error occured while loading mesh \'' + fileName + '\'');
        }
    }

    function onMeshLoadFailed(error, fileName) {
        var meshData = loadingMeshList[fileName];
        if (meshData)  {
            if (meshData.returnData) {
                for (var i = 0; i < meshData.returnData.length; i++) {
                    meshData.returnData[i].onFailed(error, fileName, meshData.returnData[i].userData);
                }
            }

            loadingMeshList[fileName] = undefined;
            delete loadingMeshList[fileName];
        }
        else {
            console.log('Unknown error occured while loading mesh \'' + fileName + '\'');
        }
    }
};
