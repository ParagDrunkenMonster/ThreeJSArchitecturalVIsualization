'use strict';

var EntryPoint = function(container)    {

    var indCurrFile = 0;
    var files = ['library/library.min.js'
                ,'viviz.min.js'];

    var szLoader = new SmartVizX.SZLoader();

    (function() {
        szLoader.load('scripts/scripts.sz', function(url, data)
        {
                loadScript();
            }, function(url, err)
            {
                console.log(errorstr)
            });

        szLoader.load('media/MainScene.sz');
    })();

    function loadScript()   {

        szLoader.loadFile('scripts/scripts.sz', files[indCurrFile], function(data, fileID)  {
                ExecuteJavascriptString(data);
            }, function(err, fileID)    {
                console.log(err);
            }, 3);
    }

    function ExecuteJavascriptString(str)   {
        setTimeout(str, 1);
        setTimeout(ProceedToNextScript, 5);
    }

    function ProceedToNextScript()  {
        indCurrFile++;
        if (indCurrFile < files.length) {
            loadScript();
        }
        else {
            var newApp = new SmartVizX.Application(container, szLoader);
			newApp.initialize();
            EntryPoint = undefined;
        }
    }
}
