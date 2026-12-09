<!DOCTYPE html>
<html lang="en">
	<head>
		<meta charset="UTF-8">
		<meta name="viewport" content="width=device-width, initial-scale=1.0">
		<title><?php echo(APPNAME); ?></title>
<?php if (assetsDelivery() == 'static') { $arrStaticPage = assetsStaticPage(); ?>
		<!-- The static delivery (ASSETDELIVERY "STATIC" in inc-env.php): the page's style sheets and scripts by
		     address, in the list's order, cached by the browser. js/assets.js finds an empty list here, so nothing
		     is asked for by name. Commands and data are sealed as ever (the shell makes the connection at startup). -->
		<script>var g_objStub = { assets: [], jsconnect: false, index: 0, delivery: 'static' };</script>
<?php echo($arrStaticPage['head']); ?>
	</head>
	<body class="desktop-mode">
<?php echo($arrStaticPage['body']); ?>
	</body>
</html>
<?php } else { ?>
	</head>
	<body class="desktop-mode">
		<!-- The whole page is this stub: one line of text and the few lines of script below. Nothing else is fetched
		     by address. The script asks the web service (this same index.php) what the page is made of (fetchassets),
		     fetches the scripts that make the secure connection - in the clear and readable, since there is no
		     connection yet - and hands over to js/assets.js, which makes the connection and then fetches every style
		     sheet, the body and every other script through it and puts them in the page. See inc-assets.php. -->
		<div id="ge-stub" style="font-family: monospace; padding: 8px;">Securing connection...</div>
		<script>
			var g_objStub = { assets: [], jsconnect: false, index: 0, delivery: 'sealed' };

			// an asset put in the page: a script runs, a style sheet applies, html joins the body
			function stubInject(strType_a, strName_a, strContent_a)
			{
				var objElement = null;

				if (strType_a === 'js')
				{
					objElement = document.createElement('script');
					objElement.text = strContent_a + '\n//# sourceURL=' + strName_a;
					document.head.appendChild(objElement);
				}
				else if (strType_a === 'css')
				{
					objElement = document.createElement('style');
					objElement.setAttribute('data-asset', strName_a);
					objElement.appendChild(document.createTextNode(strContent_a));
					document.head.appendChild(objElement);
				}
				else if (strType_a === 'html')
				{
					// in front of this script, so that once the stub's line is gone the page's own first element is the
					// body's first child (css/shell.css pads the title bar as body > div:first-child)
					objElement = document.getElementById('ge-stub');
					if (objElement)
					{
						objElement.insertAdjacentHTML('afterend', strContent_a);
					}
					else
					{
						document.body.insertAdjacentHTML('afterbegin', strContent_a);
					}
				}
			}

			// the connect-stage assets one after another, then js/assets.js takes over (assetsStart)
			function stubNext()
			{
				var objAsset = null;

				while ((g_objStub.index < g_objStub.assets.length) && (g_objStub.assets[g_objStub.index].stage !== 'connect'))
				{
					g_objStub.index++;
				}
				if (g_objStub.index < g_objStub.assets.length)
				{
					objAsset = g_objStub.assets[g_objStub.index];
					stubPost('fetchasset', objAsset.name, function(objResponse_a)
					{
						if (objResponse_a && (objResponse_a.result === 0))
						{
							stubInject(objAsset.type, objAsset.name, objResponse_a.results[0]);
							g_objStub.index++;
							stubNext();
						}
						else
						{
							stubStatus('Could not fetch ' + objAsset.name + '.');
						}
					});
				}
				else if (typeof window.assetsStart === 'function')
				{
					window.assetsStart();
				}
				else
				{
					stubStatus('The page could not start: js/assets.js is not among its assets.');
				}
			}

			// one plain request to the web service; cb_a(the response object, or null)
			function stubPost(strCommand_a, strP1_a, cb_a)
			{
				var objRequest = new XMLHttpRequest();

				objRequest.open('POST', 'index.php', true);
				objRequest.setRequestHeader('Content-Type', 'application/json; charset=utf-8');
				objRequest.onreadystatechange = function()
				{
					var objResponse = null;

					if (objRequest.readyState === 4)
					{
						try { objResponse = JSON.parse(objRequest.responseText); } catch (objError_a) { objResponse = null; }
						cb_a(objResponse);
					}
				};
				objRequest.send(JSON.stringify({ metadata: [], command: strCommand_a + ((strP1_a.length > 0) ? (' ' + strP1_a) : ''), parameters: [{ name: 'p1', value: strP1_a }] }));
			}

			// what is happening: the one line at the top of the page until the page's body is in, then a line of the
			// terminal's (#ge-clioutput .ge-loadprogress), so the page is not pushed down; js/assets.js takes it out
			// when the page is done
			function stubStatus(strText_a)
			{
				var objLine = document.getElementById('ge-stub');
				var objTerminal = document.getElementById('ge-clioutput');
				var objProgress = null;

				if (objTerminal)
				{
					if (objLine && objLine.parentNode) { objLine.parentNode.removeChild(objLine); }
					objProgress = objTerminal.querySelector('.ge-loadprogress');
					if (!objProgress)
					{
						objProgress = document.createElement('div');
						objProgress.className = 'ge-loadprogress';
						objTerminal.appendChild(objProgress);
					}
					objProgress.textContent = strText_a;
				}
				else if (objLine)
				{
					objLine.textContent = strText_a;
				}
			}

			stubPost('fetchassets', '', function(objResponse_a)
			{
				var objList = null;

				try { objList = (objResponse_a && (objResponse_a.result === 0)) ? JSON.parse(objResponse_a.results[0]) : null; } catch (objError_a) { objList = null; }
				if (objList && objList.assets)
				{
					g_objStub.assets = objList.assets;
					g_objStub.jsconnect = (objList.jsconnect === true);
					g_objStub.delivery = objList.delivery || 'sealed';
					stubNext();
				}
				else
				{
					stubStatus('The page could not start: the list of its assets did not arrive.');
				}
			});
		</script>
	</body>
</html>
<?php } ?>