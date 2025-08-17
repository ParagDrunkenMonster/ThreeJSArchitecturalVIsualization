'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.ImageManager = function(archLoader)   {

    var loadingImagesList = {};
    var imagesList = {};

    var archieveLoader = archLoader;
    var bundledTextureList;
    var allProjectImages = [];
    var loadingImages = [];
    var lastAllProjectImagesCount = 0;

    // Internal class to load image
    var ImageLoader = function(data, imageFileURL, onLoaded, onFailed)    {
        var fileURL = imageFileURL;
        var dataBuffer = data;
        var fileName = SmartVizX.Utils.getFileNameFromPath(imageFileURL);
        var onLoaded = onLoaded;
        var onFailed = onFailed;
        var imageLoader = new THREE.ImageLoader();

        var scope = this;

        scope.load = function()  {
            imageLoader.load(dataBuffer, fileURL,
                function(image) {
                    if (image)  {
                        if (onLoaded)
                            onLoaded(image, fileName);
                    }
                    else {
                        if (onFailed)
                            onFailed('Loaded image is invalid', fileName);
                    }
                },
                function()  {
                    //console.log('Loading image \'' + fileURL + '\'');
                },
                function(error)  {
                    if (onFailed)
                        onFailed('Some error occured loading image \'' + fileName + '\'', fileName);
                });
        }
    };
    // End internal class

    var scope = this;

    scope.loadImage = function(imageFileURL, onLoaded, onFailed, userData) {
        var imageFileName = SmartVizX.Utils.getFileNameFromPath(imageFileURL);
        var loadedImage = imagesList[imageFileName];

        removeFromAllProjectImage(imageFileName);

        if (loadedImage)    {
            var ind = loadingImages.indexOf(imageFileName);
            if (ind >= 0)    {
                loadingImages.splice(ind, 1);
            }

            if (onLoaded)
                onLoaded(loadedImage, imageFileName, userData);
        }
        else {
            var loadingImageData = loadingImagesList[imageFileName];
            var returnData = {onLoaded:onLoaded, onFailed:onFailed, userData:userData};
            if (loadingImageData)   {
                loadingImageData.returnData.push(returnData);
            }
            else {
                var image = {};
                image.imageFileURL = imageFileURL;
                image.imageFileName = imageFileName;
                image.returnData = [];
                image.returnData.push(returnData);
                loadingImagesList[image.imageFileName] = image;

                if (archieveLoader && ((imageFileName in bundledTextureList) && bundledTextureList[imageFileName].bundleName)) {
                    var archieveURL = SmartVizX.Settings.mediaPath + bundledTextureList[imageFileName].bundleName;
                    archieveLoader.loadFile(archieveURL, imageFileName, function(data, fileID)   {
                        var imgLoader = new ImageLoader(data, imageFileURL, onImageLoaded, onImageLoadFailed);
                        imgLoader.load();
                    }, function(err, fileID)   {
                        onImageLoadFailed(err, imageFileName)
                    }, 0); //2 json string file
                }
                else {
                    var imgLoader = new ImageLoader(null, imageFileURL, onImageLoaded, onImageLoadFailed);
                    imgLoader.load();

                    ind = loadingImages.indexOf(imageFileName);
                    if (ind < 0)    {
                        loadingImages.push(imageFileName);
                    }
                }
            }
        }
    }

    scope.getImage = function(imageFileName) {
        return imagesList[imageFileName];
    }

    scope.setBundledTexturesList = function(textures)    {
        bundledTextureList = textures;
    }

    scope.addAllProjectImages = function(images)  {
        if (images && images.length > 0)
        {
            for (var i = 0; i < images.length; i++) {
                var ind = allProjectImages.indexOf(images[i]);
                if (ind < 0)    {
                    allProjectImages.push(images[i]);
                }
            }
            //lastAllProjectImagesCount = allProjectImages.length;
        }
    }

    scope.loaderUpdate = function()    {
        if (loadingImages.length < 3)   {
            if (allProjectImages.length > 0)  {
                for (var i = loadingImages.length; i < 3; i++) {
                    if (allProjectImages.length > 0)  {
                        scope.loadImage(SmartVizX.Settings.textureFilePath + allProjectImages[0]);
                    }
                }
            }

            /*if (lastAllProjectImagesCount != allProjectImages.length)   {
                console.log("Count changed : " + allProjectImages.length);
                lastAllProjectImagesCount = allProjectImages.length
            }*/
        }
    }

    scope.moveLoadingPriorityToTop = function(prioImages) {
        if (prioImages) {
            var count = prioImages.length;

            for (var i = 0; i < count; i++) {
                var ind = allProjectImages.indexOf(prioImages[i]);
                if (ind > 0)   {
                    var temp = allProjectImages[ind];
                    allProjectImages.splice(ind, 1);
                    allProjectImages.splice(0, 0, temp);
                }
            }
        }
    }

    function onImageLoaded(image, fileName)   {
        var ind = loadingImages.indexOf(fileName);
        if (ind >= 0)    {
            loadingImages.splice(ind, 1);
        }

        removeFromAllProjectImage(fileName);

        var imageData = loadingImagesList[fileName];
        if (imageData)  {
            imagesList[fileName] = image;
            if (imageData.returnData) {
                for (var i = 0; i < imageData.returnData.length; i++) {
                    if (imageData.returnData[i].onLoaded)
                        imageData.returnData[i].onLoaded(image, fileName, imageData.returnData[i].userData);
                }
            }
            loadingImagesList[fileName] = undefined;
            delete loadingImagesList[fileName];
        }
        else {
            console.log('Unknown error occured while loading image \'' + fileName + '\'');
        }
    }

    function onImageLoadFailed(error, fileName) {
        var ind = loadingImages.indexOf(fileName);
        if (ind >= 0)    {
            loadingImages.splice(ind, 1);
        }

        removeFromAllProjectImage(fileName);

        var imageData = loadingImagesList[fileName];
        if (imageData)  {
            if (imageData.returnData) {
                for (var i = 0; i < imageData.returnData.length; i++) {
                    if (imageData.returnData[i].onFailed)
                        imageData.returnData[i].onFailed(error, fileName, imageData.returnData[i].userData);
                }
            }

            loadingImagesList[fileName] = undefined;
            delete loadingImagesList[fileName];
        }
        else {
            console.log('Unknown error occured while loading image \'' + fileName + '\'');
        }
    }

    function removeFromAllProjectImage(imgName) {
        var ind = allProjectImages.indexOf(imgName);
        if (ind >= 0)   {
            allProjectImages.splice(ind, 1);
        }
    }
};
