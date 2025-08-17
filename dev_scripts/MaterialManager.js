'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.MaterialParams = {}

SmartVizX.MaterialParams.BlendFactors = {
    "Zero" : THREE.ZeroFactor,
    "One" : THREE.OneFactor,
    "DstColor" : THREE.DstColorFactor,
    "SrcColor" : THREE.SrcColorFactor,
    "OneMinusDstColor" : THREE.OneMinusDstColorFactor,
    "SrcAlpha" : THREE.SrcAlphaFactor,
    "OneMinusSrcColor" : THREE.OneMinusSrcColorFactor,
    "DstAlpha" : THREE.DstAlphaFactor,
    "OneMinusDstAlpha" : THREE.OneMinusDstAlphaFactor,
    "SrcAlphaSaturate" : THREE.SrcAlphaSaturateFactor,
    "OneMinusSrcAlpha" : THREE.OneMinusSrcAlphaFactor
}

SmartVizX.MaterialManager = function(imgManager, archLoader)   {

    var MaterialTypes = {
            MeshBasic : 'MeshBasic',
            Lambert : 'Lambert',
            Phong : 'Phong',
            LightMapped : 'LightMapped'
    };

    var LoadingState = {
        LOADING_MATERIAL : 0,
        LOADING_MAP : 1,
        LOADING_LIGHT_MAP : 2,
        LOADED : 3
    };

    var imageManager = imgManager;
    var loadingMaterialsDataList = {};
    var materialsList = {};
    var materialDataWaitingForTexture = {};
    var archieveLoader = archLoader;

    this.loadMaterial = function(materialFileURL, onLoaded, onFailed, userData, archieveURL) {

        var materialFileName = SmartVizX.Utils.getFileNameFromPath(materialFileURL);
        var loadedMaterial = materialsList[materialFileName];

        if (loadedMaterial) {
            onLoaded(loadedMaterial, materialFileName, userData);
        }
        else {
            var loadingMaterialData = loadingMaterialsDataList[materialFileName];
            var returnData = {onLoaded:onLoaded, onFailed:onFailed, userData:userData};
            if (loadingMaterialData)    {
                loadingMaterialData.returnData.push(returnData);
            }
            else {
                var material = {};
                material.materialFileURL = materialFileURL;
                material.materialFileName = materialFileName;
                material.loadingState = LoadingState.LOADING_MATERIAL;
                material.returnData = [];
                material.returnData.push(returnData);
                loadingMaterialsDataList[material.materialFileName] = material;

                if (archieveLoader && archieveURL) {
                    archieveLoader.loadFile(archieveURL, materialFileURL, onMaterialDataLoaded, onMaterialDataLoadFailed, 2, material.materialFileName); //2 json string file
                }
                else {
                    var httpFileLoader = new SmartVizX.HttpFileLoader(materialFileURL, onMaterialDataLoaded, onMaterialDataLoadFailed, 2, material.materialFileName); //2 string JSON file
                    httpFileLoader.loadFile();
                }

            }
        }
    }

    function onMaterialDataLoaded(materialJson, fileName)  {
        var loadingMaterialData = loadingMaterialsDataList[fileName];
        if (loadingMaterialData)   {
            var jsonRoot;
            try {
                jsonRoot = JSON.parse(materialJson);
            } catch (e) {
                onMaterialLoadFailed('An exception has occured while loading the material json file "' + loadingMaterialData.materialFileURL + ' : ' + e.message, fileName);
                return;
            }

            var type = jsonRoot['type'];
            if (type && MaterialTypes[type] != undefined)   {
                var materialName = jsonRoot['name'];
                if (materialName && materialName != '')   {
                    loadingMaterialData.name = materialName;
                    loadingMaterialData.type = type;
                    if (jsonRoot['color'])  {
                        loadingMaterialData.color = loadColorData(jsonRoot['color']);
                    }

                    if (jsonRoot['transparent'])    {
                        loadingMaterialData.transparent = jsonRoot['transparent'];

                        if(jsonRoot['alphaCutOff']) {
                            loadingMaterialData.alphaCutOff = jsonRoot['alphaCutOff'];
                            var val = jsonRoot['alphaCutOffVal'];
                            loadingMaterialData.alphaCutOffVal = val;
                        }

                        if(jsonRoot['zWrite']) {
                            loadingMaterialData.zWrite = jsonRoot['zWrite'];
                        }

                        if(jsonRoot['srcBlend']) {
                            loadingMaterialData.srcBlend = jsonRoot['srcBlend'];
                        }

                        if(jsonRoot['destBlend']) {
                            loadingMaterialData.destBlend = jsonRoot['destBlend'];
                        }
                    }

                    var material = createMaterial(loadingMaterialData);
                    if (material)   {
                        loadingMaterialData.material = material;

                        var waitingForTexture = [];

                        if (jsonRoot['map'])    {
                            loadingMaterialData.map = loadTextureData(jsonRoot['map']);
                            waitingForTexture.push(loadingMaterialData.map.file);
                            var waitingForTexData = materialDataWaitingForTexture[loadingMaterialData.map.file];
                            if (waitingForTexData == undefined)  {
                                materialDataWaitingForTexture[loadingMaterialData.map.file] = [];
                            }
                            materialDataWaitingForTexture[loadingMaterialData.map.file].push(loadingMaterialData);

                            loadingMaterialData.loadingState = LoadingState.LOADING_MAP;
                            imageManager.loadImage(SmartVizX.Settings.textureFilePath + loadingMaterialData.map.file, onImageLoaded, onImageLoadFailed, 'map');
                        }

                        if (jsonRoot['lightMap'])    {
                            loadingMaterialData.lightMap = loadTextureData(jsonRoot['lightMap']);
                            waitingForTexture.push(loadingMaterialData.lightMap.file);
                            var waitingForTexData = materialDataWaitingForTexture[loadingMaterialData.lightMap.file];
                            if (waitingForTexData == undefined)  {
                                materialDataWaitingForTexture[loadingMaterialData.lightMap.file] = [];
                            }
                            materialDataWaitingForTexture[loadingMaterialData.lightMap.file].push(loadingMaterialData);

                            loadingMaterialData.loadingState = LoadingState.LOADING_LIGHT_MAP;
                            imageManager.loadImage(SmartVizX.Settings.textureFilePath + loadingMaterialData.lightMap.file, onImageLoaded, onImageLoadFailed, 'lightMap');
                        }
                        //else //Testing temporarily loading images in background
                        //{
                            callMaterialLoadedCallback(loadingMaterialData, fileName);
                        //}
                    }
                    else {
                        onMaterialLoadFailed('Unable to load material ' + loadingMaterialData.materialFileURL, fileName);
                    }
                }
                else {
                    onMaterialLoadFailed('Material name is not valid in material file ' + loadingMaterialData.materialFileURL, fileName);
                }
            }
            else {
                onMaterialLoadFailed('Material type is not valid in material file ' + loadingMaterialData.materialFileURL, fileName);
            }
        }
        else {
            console.log('Unknown error occured while loading material \'' + fileName + '\'');
        }
    }

    function callMaterialLoadedCallback(materialData, fileName)   {
        if (materialData)   {
            if (materialData.returnData) {
                var returnDataCount = materialData.returnData.length;
                for (var i = 0; i < returnDataCount; i++)   {
                    var currReturnData = materialData.returnData[i];
                    currReturnData.onLoaded(materialData.material, materialData.materialFileName, currReturnData.userData);
                }
            }
            materialsList[materialData.materialFileName] = materialData.material;

            loadingMaterialsDataList[fileName] = undefined;
            delete loadingMaterialsDataList[fileName];
        }
    }

    function onMaterialDataLoadFailed(failedText, fileName)  {
        console.log(failedText);
        var loadingMaterialData = loadingMaterialsDataList[fileName];
        if (loadingMaterialData)   {
            if (loadingMaterialData.returnData) {
                var returnDataCount = loadingMaterialData.returnData.length;
                for (var i = 0; i < returnDataCount; i++)   {
                    var currReturnData = loadingMaterialData.returnData[i];
                    currReturnData.onFailed(failedText, loadingMaterialData.materialFileName, currReturnData.userData);
                }
            }
            loadingMaterialsDataList[fileName] = undefined;
            delete loadingMaterialsDataList[fileName];
        }
        else {
            console.log('Unknown error occured while loading material \'' + fileName + '\'');
        }
    }

    function onImageLoaded(image, fileName, userData)  {

        var foundMatData = materialDataWaitingForTexture[fileName];
        if (foundMatData) {
            var waitingCount = foundMatData.length;
            for (var i = 0; i < waitingCount; i++)  {
                var currMatData = foundMatData[i];
                currMatData[userData].image = image;
                createTexture(currMatData, userData);
                currMatData.material.needsUpdate = true;
            }
            materialDataWaitingForTexture[fileName] = undefined;
            delete materialDataWaitingForTexture[fileName];

            /*for (var i = 0; i < foundMatData.length; i++)   {
                var loadingMaterialData = loadingMaterialsDataList[foundMatData[i].materialFileName];
                callMaterialLoadedCallback(loadingMaterialData, foundMatData[i].materialFileName);
            }*/
        }
        else {
            //console.log('Image is already set to material \'' + fileName + '\'');
        }
    }

    function onImageLoadFailed(error, fileName, userData)  {
        var foundMat = materialDataWaitingForTexture[fileName];
        if (foundMat) {
            for (var i = 0; i < foundMat.length; i++)   {
                console.log('Failed to load ' + userData + ' texture for material \'' + foundMat[i].materialFileName + '\'');
            }
            materialDataWaitingForTexture[fileName] = undefined;
            delete materialDataWaitingForTexture[fileName];

            /*for (var i = 0; i < foundMat.length; i++)   {
                var loadingMaterialData = loadingMaterialsDataList[foundMat[i].materialFileName];
                callMaterialLoadedCallback(loadingMaterialData, foundMat[i].materialFileName);
            }*/
        }
        else {
            console.log('Unknown error occured while loading material \'' + fileName + '\'');
        }
    }

    function createTexture(materialData, textureType)    {
        var texture = new THREE.Texture();
        texture.image = materialData[textureType].image;
		texture.needsUpdate = true;
        texture.wrapS = materialData[textureType].wrapS;
        texture.wrapT = materialData[textureType].wrapT;
        texture.repeat.set(materialData[textureType].repeatS,materialData[textureType].repeatT);
        materialData.material[textureType] = texture;
    }

    function createMaterial(materialData)   {
        var mat;
        switch(MaterialTypes[materialData.type])    {
            case MaterialTypes.MeshBasic:   {
                mat = new THREE.MeshBasicMaterial();
            }
            break;

            case MaterialTypes.Lambert: {
                mat = new THREE.MeshLambertMaterial();
            }
            break;

            case MaterialTypes.Phong:   {
                mat = new THREE.MeshPhongMaterial();
            }
            break;

            case MaterialTypes.LightMapped:  {
                mat = new THREE.MeshLambertMaterial();
            }
            break;

            default:
                return undefined;
            break;
        }

        if (materialData.color) {
            mat.color.setRGB(materialData.color.r, materialData.color.g, materialData.color.b);
            mat.opacity = materialData.color.a;
        }

        if(materialData.zWrite) {
            mat.depthWrite = materialData.zWrite
        }

        if (materialData.transparent)   {
            mat.transparent = materialData.transparent;
            if(materialData.alphaCutOff) {
                mat.alphaTest = materialData.alphaCutOffVal;
            }

            if(materialData.srcBlend) {
                mat.blendSrc = SmartVizX.MaterialParams.BlendFactors[materialData.srcBlend];
            }

            if(materialData.destBlend) {
                mat.blendDst = SmartVizX.MaterialParams.BlendFactors[materialData.destBlend];
            }
        }

        return mat;
    }

    function loadColorData(jsonColorRoot)   {
        var red = jsonColorRoot['r'];
        var green = jsonColorRoot['g'];
        var blue = jsonColorRoot['b'];
        var alpha = jsonColorRoot['a'];

        var color = {r : red, g : green, b : blue, a : alpha};
        return color;
    }

    function loadTextureData(jsonTextureRoot)   {
        var file = jsonTextureRoot['file'];
        var repeat = jsonTextureRoot['wrapS'];
        var wrapS = (jsonTextureRoot['wrapS'] && jsonTextureRoot['wrapS']=='repeat')?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;
        var wrapT = (jsonTextureRoot['wrapT'] && jsonTextureRoot['wrapT']=='repeat')?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;
        var repeatS = jsonTextureRoot['repeatS']?jsonTextureRoot['repeatS']:1;
        var repeatT = jsonTextureRoot['repeatT']?jsonTextureRoot['repeatT']:1;
        var textureData = {file : file, wrapS : wrapS, wrapT : wrapT, repeatS : repeatS, repeatT : repeatT};
        return textureData;
    }
};
