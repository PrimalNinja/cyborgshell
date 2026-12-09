m_DEFAULTPROMPT = "please outline any bugs, missing variables or security issues. please put the input filename at the top of the response and the function in front of each bug / issue";

function createProject(strProjectName_a, arrInput_a, strArguments_a) 
{
	var intI;
	
	strProjectName_a = strProjectName_a.replace(/\s+/g, '-');
	
	var objProject = 
	{
		projectName: strProjectName_a, 
		files: []
	};
	
	var strFilename = '';
	for (intI = 0; intI < arrInput_a.length; intI++) 
	{
		strFilename = arrInput_a[intI];
		objProject.files.push({
			fn: strFilename,
			mt: "",
			mte: "",
			ln: null,
			pl: "",
			arg: "",
			fl: "",
			st: ""
		});
	}
		
	for (intI = 0; intI < arrInput_a.length; intI++) 
	{
		strFilename = arrInput_a[intI];
		objProject.files.push({
			fn: 'output-' + strFilename,
			mt: "",
			mte: "",
			ln: intI + 1,
			pl: "chatgpt.xfrm",
			arg: strArguments_a,
			fl: "",
			st: ""
		});
	}

	objProject.files.push({
		fn: "chatgpt.xfrm",
		mt: "text/javascript transformer",
		mte: "text",
		ln: null,
		pl: "",
		arg: "",
		fl: "",
		st: ""
	});

	return objProject;
}

function processFile(strFilename_a)
{
	api.loadFile(strFilename_a + '.json', function(objResponse_a)
	{
		var arrInput = JSON.parse(objResponse_a.content);
		var objProject = createProject(strFilename_a, arrInput, m_DEFAULTPROMPT);
		var arrFiles = JSON.stringify(objProject);

		api.saveFile(strFilename_a + '.prj', arrFiles, function()
		{
			api.print("Project " + strFilename_a + ".prj created.");
			api.stop();
		});
	});
}

api.print("Enter project name for which a json file exists (exclude the file extension):");
api.input("", function(strFilename_a)
{
	if (strFilename_a.length > 0)
	{
		processFile(strFilename_a);
	}
});
