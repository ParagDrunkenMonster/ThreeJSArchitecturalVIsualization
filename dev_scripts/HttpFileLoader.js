'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

SmartVizX.HttpFileLoader = function(fileURL, onLoaded, onError, fileType, fileID)   {

    var FileType = {
        BINARY : 0,
        XML : 1,
    }

    var fileURL = fileURL;
    var currFileType = fileType;
    var onFileLoaded = onLoaded;
    var onLoadError = onError;
    var fileID = fileID;

    var XMLHttpState = {
        REQUEST_NOT_INITIALIZED: 0,
        SERVER_CONNECTION_ESTABLISHED: 1,
        REQUEST_RECEIVED: 2,
        PROCESSING_REQUEST: 3,
        REQUEST_FINISHED_AND_RESPONSE_IS_READY: 4,
        OK: 200,
        PAGE_NOT_FOUND: 404
    };

    var scope = this;

    // *****************************************************************************************************
    // Public functions
    // *****************************************************************************************************
    scope.loadFile = function()   {
        if ((scope.request == undefined || scope.request == null ) && document.implementation && document.implementation.createDocument) {
            var request = new XMLHttpRequest();
            request.onreadystatechange = function() {
                if (request.readyState === XMLHttpState.REQUEST_FINISHED_AND_RESPONSE_IS_READY) {
                    if (request.status === XMLHttpState.REQUEST_NOT_INITIALIZED || request.status === XMLHttpState.OK) {
                        if (request.response) {
                            if (currFileType == FileType.XML) {
                                if (request.responseXML)    {
                                    onFileLoaded(request.responseXML, fileID);
                                    scope.dispose();
                                } else {
                                    onLoadError('HttpFileLoader: Invalid XML (' + fileURL + ')', fileID);
                                    scope.dispose();
                                }
                            } else {
                                onFileLoaded(request.response, fileID);
                                scope.dispose();
                            }
                        } else {
                            onLoadError('HttpFileLoader: Empty or non-existing file (' + fileURL + ')', fileID);
                            scope.dispose();
                        }
                    }
                } else if (request.readyState === XMLHttpState.PROCESSING_REQUEST) {
                    //console.log('Loading file ' + fileURL + ' in progress...');
                }
                else if (request.readyState === XMLHttpState.PAGE_NOT_FOUND)    {
                    var fileURLLocal = fileURL;
                    if (fileURLLocal)
                        onLoadError('HttpFileLoader: Non-existing file (' + fileURLLocal + ')', fileID);
                    scope.dispose();
                }

                if (request.status === XMLHttpState.PAGE_NOT_FOUND) {
                    var fileURLLocal = fileURL;
                    if (fileURLLocal)
                        onLoadError('HttpFileLoader: Empty or non-existing file (' + fileURLLocal + ')', fileID);
                    scope.dispose();
                }
            };

            request.addEventListener("error", function(e)
            {
                onLoadError('HttpFileLoader: Empty or non-existing file (' + fileURL + ')', fileID);
                scope.dispose();
            });

            request.open("GET", fileURL, true);
            if (currFileType == FileType.BINARY)  {
                request.responseType = 'arraybuffer';
            }
            else if (currFileType == FileType.XML) {
                request.overrideMimeType('text/xml');
            }
            request.send(null);
        } else {
            onLoadError("Don't know how to parse XML!", fileID);
        }
    }

    scope.dispose = function()  {
        fileURL = null;
        currFileType = null;
        onFileLoaded = null;
        onLoadError = null;
        fileID = null;
    }

    // *****************************************************************************************************
    // Private functions
    // *****************************************************************************************************
};
