'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.SZLoader =  function(requestNewBundleToLoad)    {
    var LzFileLoadData = function(lzmaInst, url, onLoadedAndDecompress, onLoaded, onError)  {
        var lzmaInstance = lzmaInst;
        var fileURL = url;
        var onLZMALoadedAndDecompressed = onLoadedAndDecompress;
        var onLZMALoaded = onLoaded;
        var onLZMALoadError = onError;
        var loadStarted = false;
        var loadingFinished = false;
        var deCompressing = false;
        var deCompressingCompleted = false;
        var uint8Data;

        var httpFileLoader;

        var scope = this;

        scope.loadingStarted = function()   {
            return loadStarted;
        }

        scope.loadingFinished = function()   {
            return loadingFinished;
        }

        scope.isDecompressing = function()    {
            return deCompressing;
        }

        scope.isDeCompressingCompleted = function()    {
            return deCompressingCompleted;
        }

        scope.startLoading = function()    {
            if (loadStarted === false) {
                httpFileLoader = new SmartVizX.HttpFileLoader(fileURL, function(data)   {
    				uint8Data = new Uint8Array(data);
                    loadingFinished = true;
                    deCompressing = false;
                    deCompressingCompleted = false;
                    onLZMALoaded(fileURL);

                }, function(err)   {
                    onLZMALoadError(fileURL, err);
                }, 0);

                httpFileLoader.loadFile();

                loadStarted = true;
                loadingFinished = false;
                deCompressing = false;
                deCompressingCompleted = false;
            }
        }

        scope.startDecompressing = function()   {
            if (uint8Data)  {
                try {
                    deCompressing = true;
                    deCompressingCompleted = false;
                    lzmaInstance.decompress(uint8Data, onLZMADecompress, onLZMADecompressProgress);
                }
                catch(err)	{
                    deCompressingCompleted = true;
                    onLZMALoadError(fileURL, err);
                }
            }
        }

        scope.dispose = function()  {
            lzmaInstance.clear();
            lzmaInstance = null;
            httpFileLoader.dispose();
            httpFileLoader = null;
            uint8Data = null;
            fileURL = null;
            onLZMALoadedAndDecompressed = null;
            onLZMALoaded = null;
            onLZMALoadError = null;
        }

        function onLZMADecompress(result)	{
            deCompressingCompleted = true;

            if (result) {
                onLZMALoadedAndDecompressed(fileURL, result);
            }
            else {
                onLZMALoadError('Some error occured in loading file "' + fileURL + '"');
            }
        }

        function onLZMADecompressProgress(percent)	{
            //console.log('Decompressing "' + fileURL + '" : ' + percent);
        }
    }

    var ZipLoader = function(zipInst, url, buffer, onLoaded, onError)  {
        var zipInstance = zipInst;
        var fileURL = url;
        var zipBuffer = buffer;
        var onZipLoaded = onLoaded;
        var onZipLoadError = onError;
        var loadStarted = false;
        var loaded = false;

        var httpFileLoader;

        var scope = this;

        scope.loadingStarted = function()   {
            return loadStarted;
        }

        scope.loaded = function()   {
            return loaded;
        }

        scope.startLoading = function()    {
            if (loadStarted === false)    {
                if (zipBuffer)   {
                    zipInstance.loadAsync(zipBuffer).then(function (zip) {
                            loaded = true;
                            onZipLoaded(fileURL, zip);
        	           }, function(err)    {
                           onZipLoadError(fileURL, err);
                       });
                }
                else {
                    httpFileLoader = new SmartVizX.HttpFileLoader(fileURL, function(data)   {
                        zipInstance.loadAsync(data).then(function (zip, fileID) {
                            loaded = true;
                            onZipLoaded(fileURL, zip);
                	    });

                    }, function(err)   {
                        onZipLoadError(fileURL, err);
                    }, 0);


                    httpFileLoader.loadFile();
                }

                loadStarted = true;
                loaded = false;
            }
        }

        scope.dispose = function()  {
            zipInstance.clear();
            zipInstance = null;

            if (httpFileLoader) {
                httpFileLoader.dispose();
                httpFileLoader = null;
            }

            fileURL = null;
            onZipLoaded = null;
            zipBuffer = null;
            onZipLoadError = null;
        }
    }

    var FileType = {
        BINARY : 0,
        XML : 1,
    }

    var FileLoaderInZip = function(szURL, zData, zfileURL, fileLoaded, fileLoadError, fileTyp, id)  {
    	var bundleURL = szURL;
        var zipData = zData;
        var zipFileURL = zfileURL;
        var onFileInZipLoaded = fileLoaded;
        var onFileInZipLoadError = fileLoadError;
        var fileID = id;
        var fileType = fileTyp;

        var fileTypeStr = 'string';

        (function() {
            if (fileType == FileType.BINARY)    {
                fileTypeStr = 'ArrayBuffer';
            }
            else if (fileType == FileType.XML)  {
                fileTypeStr = 'string';
            }
        })();

        this.load = function()  {
        	var fileInZip = zipData.file(zipFileURL);
        	if (fileInZip)	{
	            fileInZip.async(fileTypeStr).then(
	                function(data) {
	                    if (fileType == FileType.XML)  {
	                        var xmlDoc = null;
	                        if (window.DOMParser)   {
	                            //console.log(data);
	                            try {
	                                var parser = new DOMParser();
	                                xmlDoc = parser.parseFromString(data,"text/xml");
	                                console.log(xmlDoc);
	                            } catch (e) {
	                                console.log(e);
	                            }
	                        }
	                        else {
	                            xmlDoc = new ActiveXObject("Microsoft.XMLDOM"); xmlDoc.loadXML(data);
	                        }

	                        if (onFileInZipLoaded)  {
	                            onFileInZipLoaded(xmlDoc, fileID);
	                        }
	                    }
	                    else {
	                        if (onFileInZipLoaded)  {
	                            onFileInZipLoaded(data, fileID);
	                        }
	                    }
	                },
	                function(err)   {
	                    onFileInZipLoadError(err, fileID);
	                }
	            );
	        }
	        else	{
	        	onFileInZipLoadError('Unable to find file "' + zipFileURL + '" in bundle "' + bundleURL + '"', fileID);
	        }
        }
    }

    var lzmaInstance = LZMA;
    var zipInstance = JSZip;
    var requestLoad = requestNewBundleToLoad;

    var szLoadData = {};
    var szLoadQueue = [];

    var szUncompressingQueue = [];
    var zipUncompressingQueue = [];

    var interval;

    var dirtyLZLoad = false;
    var dirtyLZDecompress = false;
    var dirtyZIPLoad = false;

    (function ()    {
        interval = setInterval(loaderUpdate, 50);
    })();

    var scope = this;

    scope.load = function(fileURL, onLoaded, onError) {

        if (szLoadData[fileURL] == undefined || szLoadData[fileURL] == null || szLoadData[fileURL].lzFileLoadData == undefined || szLoadData[fileURL].lzFileLoadData == null)  {
            if (szLoadData[fileURL] == undefined || szLoadData[fileURL] == null)  {
                szLoadData[fileURL] = {};
            }
            szLoadQueue.push(fileURL);
            szLoadData[fileURL].lzFileLoadData = new LzFileLoadData(lzmaInstance, fileURL, onLZFileLoadedAndDecompressed, onLZFileLoaded, onLZFileLoadFailed);
        }

        if (szLoadData[fileURL].loaded)    {
            if (szLoadData[fileURL].zipData)   {
                if (onLoaded)   {
                    onLoaded(fileURL, szLoadData[fileURL].zipData);
                }
            }
            else {
                if (onError)    {
                    onError(fileURL, 'Error occured on loading file "' + fileURL + '"');
                }
            }
        }
        else {
            if (szLoadData[fileURL].onLoadData == undefined || szLoadData[fileURL].onLoadData == null)    {
                szLoadData[fileURL].onLoadData = [];
            }
            szLoadData[fileURL].onLoadData.push({onLoaded:onLoaded, onError:onError});
        }

        startLoading();
    }

    scope.isLoadedOrInLoadingQueue = function(fileURL)  {
        if (szLoadData[fileURL])  {
            return true;
        }

        return false;
    }

    scope.loadFile = function(szURL, fileURLinZip, onFileLoaded, onFileLoadError, fileType, id)  {
        if (szLoadData[szURL] && szLoadData[szURL].loaded)  {
            var newFile = new FileLoaderInZip(szURL, szLoadData[szURL].zipData, fileURLinZip, onFileLoaded, onFileLoadError, fileType, id);
            newFile.load();
        }
        else {
            if (szLoadData[szURL]  == undefined || szLoadData[szURL]  == null)    {
                szLoadData[szURL]  = {};
            }

            if (szLoadData[szURL].fileLoadData == undefined || szLoadData[szURL].fileLoadData == null)    {
                szLoadData[szURL].fileLoadData = [];
            }

            szLoadData[szURL].fileLoadData.push({fileURLinZip:fileURLinZip, onLoaded:onFileLoaded, onError:onFileLoadError, fileType:fileType, id:id});

            scope.load(szURL, function(url, data)   {
                    if (szLoadData[szURL].fileLoadData && szLoadData[szURL].fileLoadData.length > 0)  {
                        var count = szLoadData[szURL].fileLoadData.length;
                        if (szLoadData[szURL].index == undefined)   {
                            szLoadData[szURL].index = 0;
                        }

                        function loadFile() {
                            var szData = szLoadData[szURL];
                            if (szData.index < szData.fileLoadData.length)  {
                                var data = szData.fileLoadData[szData.index];
                                if (data.loadStarted == undefined)  {
                                    var newFile = new FileLoaderInZip(szURL, szData.zipData, data.fileURLinZip, function(fData, fileID) {
                                        data.onLoaded(fData, fileID);
                                        szData.index++;
                                        loadFile();
                                    }, function(err, fileID)   {
                                        data.onError(err, fileID);
                                        szData.index++;
                                        loadFile();
                                    }, data.fileType, data.id);
                                    newFile.load();
                                    data.loadStarted = true;
                                }
                            }
                            else {
                                delete szData.fileLoadData;
                            }
                        }

                        loadFile();
                    }

                }, function(url, err)   {
                    console.log(err);
                });
        }
    }

    scope.dispose = function()  {
        if (szLoadData)    {
            for (var k in szLoadData) {
                if (szLoadData.hasOwnProperty(k)) {
                    if (szLoadData[k].lzFileLoadData)  {
                        szLoadData[k].lzFileLoadData.dispose();
                        delete szLoadData[k].lzFileLoadData;
                    }

                    if (szLoadData[k].zipFileLoadData)  {
                        szLoadData[k].zipFileLoadData.dispose();
                        delete szLoadData[k].zipFileLoadData;
                    }

                    if (szLoadData[k].fileLoadData)  {
                        delete szLoadData[k].fileLoadData;
                    }
                }
            }

            szLoadData = {};
            szLoadQueue = [];
            szUncompressingQueue = [];
            zipUncompressingQueue = [];
        }

        clearInterval(interval);
    }

    scope.setRequestNewBundleToLoad = function(requestNewBundleToLoad)    {
        requestLoad = requestNewBundleToLoad;
    }

    scope.anythingPending = function()  {
        return szLoadQueue.length > 0 || szUncompressingQueue.length > 0 || zipUncompressingQueue.length > 0;
    }

    scope.prioritizeLoadingIfInQueue = function(szList)    {
        /*if (szList && szLoadQueue.length > 0) {
            var count = szList.length;
            var url = szLoadQueue[0];

            var indexToPush = szLoadData[url].lzFileLoadData.loadingStarted()?1:0;
            for (var i = 0; i < count; i++) {
                var ind = szLoadQueue.indexOf[szList[i]];
                if (ind > indexToPush)    {
                    szLoadQueue.splice(ind, 1);
                    szLoadQueue.splice(indexToPush, 0, szList[i]);
                    //console.log('Prioritized bundle : ########################### ' + szList[i]);
                }
            }
        }*/
    }

    function startLoading() {
        if (szLoadQueue.length > 0) {
            var url = szLoadQueue[0];

            if (szLoadData[url].lzFileLoadData.loadingStarted() === false && szLoadData[url].lzFileLoadData.loadingFinished() === false)   {
                szLoadData[url].lzFileLoadData.startLoading();
                return true;
            }
        }

        return false;
    }

    function onLZFileLoadedAndDecompressed(url, data)   {
        dirtyLZDecompress = true;
        zipUncompressingQueue.push(url);
        szUncompressingQueue.splice(0, 1);
        szLoadData[url].lzData = data;

        startZipDecompress();
    }

    function startZipDecompress()   {
        if (zipUncompressingQueue.length > 0)   {
            var url = zipUncompressingQueue[0];
            if (szLoadData[url].zipFileLoadData == undefined || szLoadData[url].zipFileLoadData == null || szLoadData[url].zipFileLoadData.loadingStarted() === false)    {
                if (szLoadData[url].zipFileLoadData == undefined || szLoadData[url].zipFileLoadData == null)    {
                    szLoadData[url].zipFileLoadData = new ZipLoader(zipInstance, url, szLoadData[url].lzData, onZIPLoaded, onZIPLoadFailed);
                }
                szLoadData[url].zipFileLoadData.startLoading();
                return true;
            }
        }

        return false;
    }

    function onLZFileLoaded(url)  {
        dirtyLZLoad = true;
        szLoadQueue.splice(0, 1);
        szUncompressingQueue.push(url);

        startLZDecompress();
    }

    function startLZDecompress() {
        if (szUncompressingQueue.length > 0)    {
            var url = szUncompressingQueue[0];

            if (szLoadData[url] && szLoadData[url].lzFileLoadData.loadingFinished() === true && szLoadData[url].lzFileLoadData.isDecompressing() === false)   {
                szLoadData[url].lzFileLoadData.startDecompressing();
                return true;
            }
        }

        return false;
    }

    function onLZFileLoadFailed(url, err)    {
        szLoadQueue.splice(0, 1);
        szUncompressingQueue.splice(0, 1);
        szLoadData[url].lzFileLoadData.dispose();
        delete szLoadData[url].lzFileLoadData;

        if (szLoadData[url].onLoadData)    {
            var count = szLoadData[url].onLoadData.length;

            for (var i = 0; i < count; i++) {
                if (szLoadData[url].onLoadData[i].onError)
                    szLoadData[url].onLoadData[i].onError(err);
            }

            delete szLoadData[url].onLoadData;
        }
        startLoading();
    }

    function onZIPLoaded(url, data) {
        dirtyZIPLoad = true;

        szLoadData[url].zipData = data;
        szLoadData[url].loaded = true;

        zipUncompressingQueue.splice(0, 1);

        if (szLoadData[url].onLoadData)    {
            var count = szLoadData[url].onLoadData.length;

            for (var i = 0; i < count; i++) {
                if (szLoadData[url].onLoadData[i].onLoaded)  {
                    szLoadData[url].onLoadData[i].onLoaded(url, szLoadData[url].zipData);
                }
            }
        }

        delete szLoadData[url].onLoadData;

        szLoadData[url].lzFileLoadData.dispose();
        delete szLoadData[url].lzFileLoadData;

        szLoadData[url].zipFileLoadData.dispose();
        delete szLoadData[url].zipFileLoadData;

        delete szLoadData[url].lzData;

        startLoading();
    }

    function onZIPLoadFailed(url, err)  {
        dirtyZIPLoad = true;

        zipUncompressingQueue.splice(0, 1);

        delete szLoadData[url].onLoadData;

        szLoadData[url].lzFileLoadData.dispose();
        delete szLoadData[url].lzFileLoadData;

        szLoadData[url].zipFileLoadData.dispose();
        delete szLoadData[url].zipFileLoadData;

        if (szLoadData[url].onLoadData)    {
            var count = szLoadData[url].onLoadData.length;

            for (var i = 0; i < count; i++) {
                if (szLoadData[url].onLoadData[i].onError)  {
                    szLoadData[url].onLoadData[i].onError(url, err);
                }
            }

            delete szLoadData[url].onLoadData;
        }

        delete szLoadData[url].lzData;

        startLoading();
    }

    function loaderUpdate() {
        if (dirtyLZLoad)    {
            if (startLoading()) {
                dirtyLZLoad = false;
            }
            else {
                if (requestLoad && szLoadQueue && szLoadQueue.length == 0)    {
                    var newPackToLoad = requestLoad();
                    if (newPackToLoad && newPackToLoad != '')   {
                        scope.load(newPackToLoad);
                    }
                }
            }
        }

        if (dirtyLZDecompress)  {
            if (startLZDecompress())    {
                dirtyLZDecompress = false;
            }
        }

        if (dirtyZIPLoad)   {
            if (startZipDecompress())   {
                dirtyZIPLoad = false;
            }
        }
    }
};
