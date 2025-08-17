'use strict';

if (SmartVizX === undefined)
  var SmartVizX = {};

(function() {

    SmartVizX.ViViZUI_TYPE = {
        None:0,
        MainViewStateUI:1,
        BuildingViewStateUI:2,
        FloorViewStateUI:3,
        ApartmentViewStateUI:4,
        WalkthroughStateUI:5,
        BalconyViewStateUI:6,
        FreeApartmentWalkStateUI:7,

        Count:8
    };

    SmartVizX.ViViZUI = function(cont)   {
        SmartVizX.EventHandler.call(this);
        var buttons = {};
        var buttonsByName = {};
        var container = cont;
        var backgroundPanel = null;
        var panelHeightPercent = 7.5;
        var vivizUIStyleElement = null;
        var infoBox = null;

        var States = {
            Disabled:0,
            Enabled:1,
            FadingToHide:2,
            FadingToShow:3
        }

        var FadeState = {
            Black:0,
            Transparent:1,
            FadeToBlack:2,
            FadeToTransparent:3
        }

        var currState = States.Disabled;
        var currUIType = SmartVizX.ViViZUI_TYPE.None;
        var prvUIType = currUIType;
        var currOpacity = 1.0;
        var fadeSpeed = 2.0;
        var maxLeft = -1;
        var buttonWidthPercent = 1;

        var compas;
        var compasOffsetPercent = 25;//% of the width of button
        var screenFader = null;
        var loadingOverlay = null;

        var screenFadeState = FadeState.Black;
        var screenFadeSpeed = 1.0;
        var currScreenFadeOpacity = 1.0;

        var loadingIcon = null;
        var loadingSpinnerThicknessPercent = 1;
        var loadingSpinnerHeightPercent = 5;
        var loadingSpinnerCloseButton = null;

        var scope = this;

        (function(){
            if (initStyleElement()) {
                computeSizePercentages();
                initBackgroundPanel();
                initButtons();
                initInfoBox();
                initCompas();
                initScreenFaderAndLoadingIcon();

                currState = States.Disabled;
                screenFadeState = FadeState.Black;
                screenFadeSpeed = 1.0;
                currScreenFadeOpacity = 1.0;
            }
        })();

        function computeSizePercentages()   {
            var panelWidth = container.clientWidth;
            var panelHeight = container.clientHeight * (panelHeightPercent / 100);
            buttonWidthPercent = 100 * panelHeight/panelWidth;
            compasOffsetPercent = 0.25 * buttonWidthPercent;
        }

        scope.ViViZUI_setUITypeInternal = function(uiType)  {
            if (currUIType == uiType)   {
                return;
            }

            prvUIType = currUIType;
            currUIType = uiType;
            currState = States.FadingToHide;
            setUITypeEnable(prvUIType, false);
        }

        scope.ViViZUI_updateInternal = function (delta_time)    {
            updateButtonFade(delta_time);
            updateScreenFade(delta_time);
        }

        function updateButtonFade(delta_time)   {
            switch(currState)   {
                case States.Disabled:   {

                }
                break;
                case States.Enabled:    {

                }
                break;
                case States.FadingToHide:   {
                    currOpacity -= fadeSpeed * delta_time;
                    if (currOpacity <= 0)   {
                        currOpacity = 0.0;
                        setUITypeVisible(prvUIType, false);
                        setUITypeVisible(currUIType, true);
                        currState = States.FadingToShow;
                    }
                    else {
                        setOpacityToUIType(prvUIType, currOpacity);
                    }
                }
                break;
                case States.FadingToShow:   {
                    currOpacity += fadeSpeed * delta_time;
                    if (currOpacity >= 1.0) {
                        currOpacity = 1.0;
                        setUITypeVisible(currUIType, true);
                        setUITypeEnable(currUIType, true);
                        setOpacityToUIType(currUIType, 1.0);
                        currState = States.Enabled;
                    }
                    else {
                        setOpacityToUIType(currUIType, currOpacity);
                    }
                }
                break;
            }
        }

        function initStyleElement() {

            var head = document.head || document.getElementsByTagName('head')[0];

            if (head)   {
                vivizUIStyleElement = document.createElement('style');
                vivizUIStyleElement.id = 'VivizUIStyleElement';

                var css = '#ViVizUIButtonBackground {position:absolute; width:100%; background-color:black}';// background css
                //button css;
                css += '.ViVizUIButton {position:absolute; height:100%; outline:none; border-color:black; background-color:black; background-repeat:no_repeat; background-size:100% 100%; -webkit-transition-duration:0.4s; transition-duration:0.4s}';
                //button hover
                css += '.ViVizUIButton:hover:enabled {border-color:green;}';

                //compas css;
                css += '.ViVizUICompas {position:absolute; height:100%; outline:none; border:none; background-size:100% 100%; }';

                //Compass img css
                css += '.ViVizUICompas img{border:none, outline:none}';

                var panelHeight = container.clientHeight * (loadingSpinnerThicknessPercent / 100);

                //Loading spinner
                css += '.ViVizUILoadingIcon {border:' + panelHeight + 'px solid #f3f3f3; border-top: ' + panelHeight + 'px solid #3498db; border-radius: 50%; animation: spin 2s linear infinite;}';

                css += '@keyframes spin { 0% {transform: rotate(0deg); }  100% { transform: rotate(360deg); }   }'

                //Loading spinner close button
                css += '.ViVizUILoadingIconClose {cursor: pointer; color: white; border: 2px solid #AEAEAE; border-radius: 30px; background: #605F61; font-size: 25px; font-weight: bold; display: inline-block;'
                css += 'line-height: 0px; padding: 11px 3px;}';

                /*
                .close-icon
                {
                  display:block;
                  box-sizing:border-box;
                  width:20px;
                  height:20px;
                  border-width:3px;
                  border-style: solid;
                  border-color:red;
                  border-radius:100%;
                  background: -webkit-linear-gradient(-45deg, transparent 0%, transparent 46%, white 46%,  white 56%,transparent 56%, transparent 100%), -webkit-linear-gradient(45deg, transparent 0%, transparent 46%, white 46%,  white 56%,transparent 56%, transparent 100%);
                  background-color:red;
                  box-shadow:0px 0px 5px 2px rgba(0,0,0,0.5);
                  transition: all 0.3s ease;
                }
                */

                vivizUIStyleElement.type = 'text/css';
                if (vivizUIStyleElement.styleSheet) {
                  vivizUIStyleElement.styleSheet.cssText = css;
                } else  {
                  vivizUIStyleElement.appendChild(document.createTextNode(css));
                }

                head.appendChild(vivizUIStyleElement);

                return true;
            }

            return false;
        }

        function initBackgroundPanel()   {
            if (backgroundPanel == null || backgroundPanel == undefined)    {
                backgroundPanel = document.createElement('div');
                backgroundPanel.name = 'ViVizUIButtonBackground';
                backgroundPanel.id = 'ViVizUIButtonBackground';
                updateUIBackgroundPanelSize();
                container.appendChild(backgroundPanel);
            }
        }

        function updateUIBackgroundPanelSize()  {
            backgroundPanel.style.left = 0 + '%';
            backgroundPanel.style.top = (100 - panelHeightPercent) + '%';
            backgroundPanel.style.height = panelHeightPercent + '%';
        }

        function initInfoBox()  {
            infoBox = document.createElement('div');
            infoBox.style.position = 'absolute';
            infoBox.name = 'ViVizUIInfoBox';
            infoBox.id = 'ViVizUIInfoBox';
            infoBox.style.textAlign = 'center';
            infoBox.style.paddingTop = '1%';//don't know how center yet
            infoBox.style.top = '0%';
            infoBox.style.height = '100%';
            updateInfoBoxSize();

            //infoBox.innerHTML = 'This is a test text, remove after its completed, and this is a long text';

            backgroundPanel.appendChild(infoBox);
        }

        function updateInfoBoxSize()    {
            infoBox.style.left = maxLeft + '%';
            infoBox.style.right = (compasOffsetPercent + buttonWidthPercent) + '%';
        }

        function initButtons()   {
            if (backgroundPanel)    {
                addButtonToView(SmartVizX.ViViZUI_TYPE.MainViewStateUI, 'Home', 'common/texture/Home.png', 'Home', 'onGoHome');
                addButtonToView(SmartVizX.ViViZUI_TYPE.MainViewStateUI, 'PreviousVantage', 'common/texture/PreviousVantage.png', 'Previous vantage point', 'onPrevious');
                addButtonToView(SmartVizX.ViViZUI_TYPE.MainViewStateUI, 'NextVantage', 'common/texture/NextVantage.png', 'Next vantage point', 'onNext');
                addButtonToView(SmartVizX.ViViZUI_TYPE.MainViewStateUI, 'AerialView', 'common/texture/AerialView.png', 'Aerial view', 'onAerialView');
                //addButtonToView(SmartVizX.ViViZUI_TYPE.MainViewStateUI, 'Sundial', 'common/texture/Sundial.png', 'Sundial', 'onSunDial');

                //addButtonToView(SmartVizX.ViViZUI_TYPE.BuildingViewStateUI, 'Home', 'common/texture/Home.png', 'Home', 'onGoHome');
                addButtonToView(SmartVizX.ViViZUI_TYPE.BuildingViewStateUI, 'Back', 'common/texture/Back.png', 'Back to building selection view', 'onBack');
                //addButtonToView(SmartVizX.ViViZUI_TYPE.BuildingViewStateUI, 'TurnLeft', 'common/texture/RotateLeft.png', 'Turn left', 'onCameraTurnLeft');
                //addButtonToView(SmartVizX.ViViZUI_TYPE.BuildingViewStateUI, 'TurnRight', 'common/texture/RotateRight.png', 'Turn right', 'onCameraTurnRight');

                addButtonToView(SmartVizX.ViViZUI_TYPE.FloorViewStateUI, 'Back', 'common/texture/Back.png', 'Back to floor selection view', 'onBack');
                addButtonToView(SmartVizX.ViViZUI_TYPE.FloorViewStateUI, 'TurnLeft', 'common/texture/RotateLeft.png', 'Turn left', 'onCameraTurnLeft');
                addButtonToView(SmartVizX.ViViZUI_TYPE.FloorViewStateUI, 'TurnRight', 'common/texture/RotateRight.png', 'Turn right', 'onCameraTurnRight');

                addButtonToView(SmartVizX.ViViZUI_TYPE.ApartmentViewStateUI, 'Back', 'common/texture/Back.png', 'Back to apartment selection view', 'onBack');
                addButtonToView(SmartVizX.ViViZUI_TYPE.ApartmentViewStateUI, 'TurnLeft', 'common/texture/RotateLeft.png', 'Turn left', 'onCameraTurnLeft');
                addButtonToView(SmartVizX.ViViZUI_TYPE.ApartmentViewStateUI, 'TurnRight', 'common/texture/RotateRight.png', 'Turn right', 'onCameraTurnRight');
                addButtonToView(SmartVizX.ViViZUI_TYPE.ApartmentViewStateUI, 'ToggleFurniture', 'common/texture/ToggleFurniture.png', 'Toggle furniture', 'onToggleFurniture');
                addButtonToView(SmartVizX.ViViZUI_TYPE.ApartmentViewStateUI, 'Tour', 'common/texture/TourApartment.png', 'Tour apartment', 'onStartTour');

                addButtonToView(SmartVizX.ViViZUI_TYPE.WalkthroughStateUI, 'Back', 'common/texture/Back.png', 'Back to apartment view', 'onBack');
                //addButtonToView(SmartVizX.ViViZUI_TYPE.WalkthroughStateUI, 'BalconyView', 'common/texture/BalconyView.png', 'Go to balcony view', 'onShowBalconyView');
                addButtonToView(SmartVizX.ViViZUI_TYPE.WalkthroughStateUI, 'ToggleFurniture', 'common/texture/ToggleFurniture.png', 'Toggle furniture', 'onToggleFurniture');

                addButtonToView(SmartVizX.ViViZUI_TYPE.BalconyViewStateUI, 'Back', 'common/texture/Back.png', 'Back to tour apartment', 'onBack');
                addButtonToView(SmartVizX.ViViZUI_TYPE.BalconyViewStateUI, 'PreviousVantage', 'common/texture/PreviousVantage.png', 'Previous vantage point', 'onPrevious');
                addButtonToView(SmartVizX.ViViZUI_TYPE.BalconyViewStateUI, 'NextVantage', 'common/texture/NextVantage.png', 'Next vantage point', 'onNext');

                addButtonToView(SmartVizX.ViViZUI_TYPE.FreeApartmentWalkStateUI, 'Back', 'common/texture/Back.png', 'Back to tour apartment', 'onBack');
                //addButtonToView(SmartVizX.ViViZUI_TYPE.FreeApartmentWalkStateUI, 'BalconyView', 'common/texture/BalconyView.png', 'Go to balcony view', 'onShowBalconyView');
                addButtonToView(SmartVizX.ViViZUI_TYPE.FreeApartmentWalkStateUI, 'ToggleFurniture', 'common/texture/ToggleFurniture.png', 'Toggle furniture', 'onToggleFurniture');
                //addButtonToView(SmartVizX.ViViZUI_TYPE.FreeApartmentWalkStateUI, 'Tour', 'common/texture/TourApartment.png', 'Tour apartment', 'onStartTour');
            }
        }

        function initScreenFaderAndLoadingIcon()  {
            if (backgroundPanel && screenFader == null)    {
                screenFader = document.createElement('div');
                screenFader.name = 'ViVizUIScreenFader';
                screenFader.id = 'ViVizUIScreenFader';
                screenFader.style.position = 'absolute';
                screenFader.style.left = '0%';
                screenFader.style.width = '100%';
                screenFader.style.top = '0%';
                screenFader.style.height = '100%';
                screenFader.style.backgroundColor = 'black';

                container.appendChild(screenFader);

                loadingOverlay = screenFader.cloneNode(false);
                loadingOverlay.name = 'ViVizUILoadingOverlay';
                loadingOverlay.id = 'ViVizUILoadingOverlay';

                container.appendChild(loadingOverlay);

                var panelWidth = container.clientWidth;
                var panelHeight = container.clientHeight * (loadingSpinnerHeightPercent / 100);
                var widthPercent = 100 * panelHeight/panelWidth;

                loadingIcon = document.createElement('div');
                loadingIcon.name = 'ViVizUILoadingIcon';
                loadingIcon.id = 'ViVizUILoadingIcon';
                loadingIcon.className = 'ViVizUILoadingIcon';
                loadingIcon.style.position = 'absolute';
                loadingIcon.style.left = (50 - widthPercent * 0.5 ) + '%';
                loadingIcon.style.width = widthPercent + '%';
                loadingIcon.style.top = (50 - loadingSpinnerHeightPercent * 0.5 ) + '%';
                loadingIcon.style.height = loadingSpinnerHeightPercent + '%';
                loadingIcon.style.visibility = 'hidden';

                container.appendChild(loadingIcon);

                loadingSpinnerCloseButton = document.createElement('div');
                loadingSpinnerCloseButton.name = 'ViVizUILoadingIconClose';
                loadingSpinnerCloseButton.id = 'ViVizUILoadingIconClose';
                loadingSpinnerCloseButton.className = 'ViVizUILoadingIconClose';
                loadingSpinnerCloseButton.style.position = 'absolute';
                loadingSpinnerCloseButton.style.visibility = 'hidden';

                widthPercent = 100 * 25/panelWidth;

                loadingSpinnerCloseButton.style.left = (100 - widthPercent) + '%';
                loadingSpinnerCloseButton.style.top = '0%';

                loadingSpinnerCloseButton.innerHTML = 'X';

                loadingSpinnerCloseButton.onclick = onCloseLoadingSpinner;

                container.appendChild(loadingSpinnerCloseButton);
            }
        }

        function updateLoadingScreenTransform() {
            var panelWidth = container.clientWidth;
            var panelHeight = container.clientHeight * (loadingSpinnerHeightPercent / 100);
            var widthPercent = 100 * panelHeight/panelWidth;

            loadingIcon.style.left = (50 - widthPercent * 0.5 ) + '%';
            loadingIcon.style.width = widthPercent + '%';
            loadingIcon.style.top = (50 - loadingSpinnerHeightPercent * 0.5 ) + '%';
            loadingIcon.style.height = loadingSpinnerHeightPercent + '%';

            widthPercent = 100 * 25/panelWidth;

            loadingSpinnerCloseButton.style.left = (100 - widthPercent) + '%';
            loadingSpinnerCloseButton.style.top = '0%';
        }

        function onCloseLoadingSpinner()    {
            scope.setLoadingVisible(false);
            scope.executeEventCallbacks('onStopLoading', null);
        }

        function addButtonToView(uiType, name, imageURL, onHoverText, onClickEvent)  {

            if (uiType > 0 && uiType < SmartVizX.ViViZUI_TYPE.Count)    {
                if (buttons[uiType] == undefined || buttons[uiType] == null)    {
                    buttons[uiType] = [];
                    buttonsByName[uiType] = {};
                }

                var buttonCount = buttons[uiType].length;

                var newButton = createButtonElement(name, imageURL, buttonWidthPercent, buttonCount * buttonWidthPercent);
                buttons[uiType].push(newButton);
                (buttonsByName[uiType])[name] = newButton;

                if (onHoverText)    {
                    newButton.onmouseover = function()  {
                        var hoverText = onHoverText;
                        infoBox.innerHTML = hoverText;
                    }
                }

                if (onClickEvent)   {
                    newButton.onclick = function()  {
                        var clickEvent = onClickEvent;
                        scope.executeEventCallbacks(clickEvent, null);
                    }
                }

                if (maxLeft < (buttonCount + 1) * buttonWidthPercent)   {
                    maxLeft = (buttonCount + 1) * buttonWidthPercent;
                }

                backgroundPanel.appendChild(newButton);
            }
        }

        function createButtonElement(name, imageURL, widthPercent, posPercent)    {

            var element = document.createElement("input");
            element.type = 'button'
            element.name = name;
            element.className = 'ViVizUIButton';
            element.style.top = '0%';
            element.style.left = posPercent + '%';
            element.style.width = widthPercent + '%';
            element.style.backgroundImage = "url(" + imageURL +  ")";
            element.disabled = true;
            element.style.visibility = 'hidden';
            element.style.opacity = 0;

            return element;
        }

        function updateButtonTransform()    {

            maxLeft = -1;

            for (var uiType = SmartVizX.ViViZUI_TYPE.MainViewStateUI; uiType < SmartVizX.ViViZUI_TYPE.Count; uiType++)    {
                var buttonCount = buttons[uiType].length;

                for (var i = 0; i < buttonCount; i++)   {
                    (buttons[uiType])[i].style.left = i * buttonWidthPercent + '%';
                    (buttons[uiType])[i].style.width = buttonWidthPercent + '%';

                    if (maxLeft < (i + 1) * buttonWidthPercent)   {
                        maxLeft = (i + 1) * buttonWidthPercent;
                    }
                }
            }
        }

        function initCompas()    {
            compas = document.createElement("img");
            compas.setAttribute('src', 'common/texture/Compass.png');
            compas.type = 'img';
            compas.name = 'ViVizUICompas';
            compas.className = 'ViVizUICompas';
            compas.style.top = '0%';
            updateCompassTransform();
            //element.disabled = true;

            backgroundPanel.appendChild(compas);
        }

        function updateCompassTransform()   {
            compas.style.right = compasOffsetPercent + '%';
            compas.style.width = buttonWidthPercent + '%';
        }

        scope.ViViZUI_setCompasAngleInternal = function(angDeg) {
            compas.style.transform = 'rotate(' + angDeg + 'deg)';
        }

        function setOpacityToUIType(uiType, opacity)    {
            if (uiType > 0 && uiType < SmartVizX.ViViZUI_TYPE.Count)    {
                var uiTypeData = buttons[uiType];

                if (uiTypeData && uiTypeData.length > 0) {
                    var buttonCount = uiTypeData.length;

                    for (var i = 0; i < buttonCount; i++)   {
                        var currBttn = uiTypeData[i];
                        currBttn.style.opacity = opacity;
                    }
                }
            }
        }

        function setUITypeVisible(uiType, visible)    {
            if (uiType > 0 && uiType < SmartVizX.ViViZUI_TYPE.Count)    {
                var uiTypeData = buttons[uiType];

                if (uiTypeData && uiTypeData.length > 0) {
                    var buttonCount = uiTypeData.length;

                    for (var i = 0; i < buttonCount; i++)   {
                        var currBttn = uiTypeData[i];
                        currBttn.style.visibility = visible?'visible':'hidden';
                    }
                }
            }
        }

        function setUITypeEnable(uiType, enable)    {
            if (uiType > 0 && uiType < SmartVizX.ViViZUI_TYPE.Count)    {
                var uiTypeData = buttons[uiType];

                if (uiTypeData && uiTypeData.length > 0) {
                    var buttonCount = uiTypeData.length;

                    for (var i = 0; i < buttonCount; i++)   {
                        var currBttn = uiTypeData[i];
                        currBttn.disabled = !enable;
                    }
                }
            }
        }

        function ViViZUI_disposeInternal()  {
            if (backgroundPanel)    {
                for (var i = 0; i < SmartVizX.ViViZUI_TYPE; i++)    {
                    disposeUIType(i);
                }

                buttons = {};
                buttonsByName = {};
                container = null;

                infoBox.parentNode.removeChild(infoBox);
                infoBox = null;

                backgroundPanel.parentNode.removeChild(backgroundPanel);
                backgroundPanel = null;

                screenFader.parentNode.removeChild(screenFader);
                screenFader = null;

                loadingOverlay.parentNode.removeChild(loadingOverlay);
                loadingOverlay = null;
            }
        }

        function disposeUIType(uiType)  {
            if (uiType > 0 && uiType < SmartVizX.ViViZUI_TYPE.Count)    {
                var uiTypeData = buttons[uiType];

                if (uiTypeData && uiTypeData.length > 0) {
                    var buttonCount = uiTypeData.length;

                    for (var i = 0; i < buttonCount; i++)   {
                        var currBttn = uiTypeData[i];
                        currBttn.removeAttribute('onclick');
                        currBttn.removeAttribute('onmouseover');
                        currBttn.parentNode.removeChild(currBttn);
                        uiTypeData[i] = null;
                    }
                }

                uiTypeData = null;
            }
        }

        scope.ViViZUI_setInfoTextInternal = function(text)  {
            if (infoBox)    {
                infoBox.innerHTML = text;
            }
        }

        function updateScreenFade(delta_time) {
            //screenFadeState = FadeState.Black;
            //screenFadeSpeed = 1.0;
            //currScreenFadeOpacity = 1.0;

            switch(screenFadeState) {
                case FadeState.Black:   {

                }
                break;

                case FadeState.Transparent: {

                }
                break;

                case FadeState.FadeToBlack: {
                    currScreenFadeOpacity += screenFadeSpeed * delta_time;
                    if (currScreenFadeOpacity >= 1.0)   {
                        currScreenFadeOpacity = 1.0;
                        screenFader.style.opacity = currScreenFadeOpacity;
                        scope.executeEventCallbacks('onFadedToBlack', null);
                        screenFadeState = FadeState.FadeToTransparent;
                    }
                    else {
                        screenFader.style.opacity = currScreenFadeOpacity;
                    }
                }
                break;

                case FadeState.FadeToTransparent:   {
                    currScreenFadeOpacity -= screenFadeSpeed * delta_time;
                    if (currScreenFadeOpacity <= 0.0)   {
                        currScreenFadeOpacity = 0.0;
                        screenFader.style.visibility = 'hidden';
                        screenFadeState = FadeState.Transparent;
                        scope.executeEventCallbacks('onFadedToTransparent', null);
                    }
                    else {
                        screenFader.style.opacity = currScreenFadeOpacity;
                    }
                }
                break;
            }
        }

        scope.ViViZUI_fadeToBlackInternal = function()  {
            if (screenFader && screenFadeState == FadeState.Transparent)   {
                screenFadeState = FadeState.FadeToBlack;
                screenFader.style.visibility = 'visible';
            }
        }

        scope.ViViZUI_fadeToTransparentInternal = function()    {
            if (screenFader && screenFadeState == FadeState.Black)   {
                screenFadeState = FadeState.FadeToTransparent;
            }
        }

        scope.ViViZUI_setButtonEnableForUIInternal = function(uiType, buttonName, enabled)   {
            if (uiType > 0 && uiType < SmartVizX.ViViZUI_TYPE.Count)    {
                var uiTypeData = buttonsByName[uiType];
                if (uiTypeData[buttonName]) {
                    uiTypeData[buttonName].style.visibility = enabled ? 'visible':'hidden';
                    uiTypeData[buttonName].disabled = !enabled;
                }
            }
        }

        scope.ViViZUI_setLoadingVisibleleInternal = function(visible)   {
            if (visible)    {
                loadingOverlay.style.opacity = 0.5;
                loadingOverlay.style.visibility = 'visible';
                loadingIcon.style.visibility = 'visible';
                loadingSpinnerCloseButton.style.visibility = 'visible';
            }
            else {
                loadingOverlay.style.opacity = 0.0;
                loadingOverlay.style.visibility = 'hidden';
                loadingIcon.style.visibility = 'hidden';
                loadingSpinnerCloseButton.style.visibility = 'hidden';
            }
        }

        scope.ViViZUI_onWindowResizeInternal = function()   {
            computeSizePercentages();
            updateUIBackgroundPanelSize();
            updateButtonTransform();
            updateCompassTransform();
            updateInfoBoxSize();
            updateLoadingScreenTransform();
        }
    }

    SmartVizX.ViViZUI.prototype = Object.create( SmartVizX.EventHandler.prototype );
    SmartVizX.ViViZUI.prototype.constructor = SmartVizX.ViViZUI;

    SmartVizX.ViViZUI.prototype.setUIType = function(uiType)  {
        this.ViViZUI_setUITypeInternal(uiType);
    }

    SmartVizX.ViViZUI.prototype.update = function(delta_time)  {
        SmartVizX.EventHandler.prototype.update(this, delta_time);
        this.ViViZUI_updateInternal(delta_time);
    }

    SmartVizX.ViViZUI.prototype.dispose = function() {
        SmartVizX.EventHandler.prototype.dispose(this);
        this.ViViZUI_disposeInternal();
    }

    SmartVizX.ViViZUI.prototype.setInfoText = function(text)    {
        this.ViViZUI_setInfoTextInternal(text);
    }

    SmartVizX.ViViZUI.prototype.fadeToBlack = function()    {
        this.ViViZUI_fadeToBlackInternal();
    }

    SmartVizX.ViViZUI.prototype.fadeToTransparent = function()    {
        this.ViViZUI_fadeToTransparentInternal();
    }

    SmartVizX.ViViZUI.prototype.setCompasAngle = function(angDeg)    {
        this.ViViZUI_setCompasAngleInternal(angDeg);
    }

    SmartVizX.ViViZUI.prototype.setLoadingVisible = function(visible)    {
        this.ViViZUI_setLoadingVisibleleInternal(visible);
    }

    SmartVizX.ViViZUI.prototype.onWindowResize = function() {
        this.ViViZUI_onWindowResizeInternal();
    }

    /*SmartVizX.ViViZUI.prototype.setButtonEnableForUI = function(uiType, buttonName, enabled)    {
        this.ViViZUI_setButtonEnableForUIInternal(uiType, buttonName, enabled);
    }*/

})();
