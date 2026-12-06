<?php
// inc-body.php - the page's body, as an asset (system/assets.json: body.html): the stub (inc-html.php) fetches it
// through the web service after the connection is made and puts it in the page, before the shell's scripts run.
// (c) 2026 Cyborg Unicorn Pty Ltd.
?>
		<div id="ge-clititlebar" style="width:100%; display: flex; justify-content: space-between;">
			<div class="gs-clioutput"><?php echo(APPNAME . " " . VERSION); ?></div>
			<div class="gs-clioutput" style="text-align:right;"><?php echo(AUTHOR); ?></div>
		</div>
		<hr>

		<div id="ocr-container" class="gs-ocr-container"></div>

		<div id="ge-clidesktop" class="gs-clidesktop">	<!-- forms go in here -->
			<div id="ge-clicontainer" class="gs-clicontainer">	<!-- CLI container -->
				<div class="gs-clicontent ge-clicontent">
					<div id="ge-clioutput" class="gs-clioutput"></div>
					<input type="email" autocorrect="none" autocapitalize="none" id="ge-clicommand" class="gs-clicommand ge-clicommand" autofocus />
				</div>
			</div>
		</div>
		<hr>
		<div class="ge-clitaskbar gs-clitaskbar"><span id="ge-clilock"></span>By your command...</div>
