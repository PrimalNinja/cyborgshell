// ES5 check: every client script must parse as ECMAScript 5
// usage: node test-es5.js <repository dir>   (needs acorn, run-tests.sh installs it outside the repository)
// ES5

var g_fs = require('fs');
var g_path = require('path');
var g_acorn = require('acorn');

var g_strRootDir = process.argv[2];
var g_intPassed = 0;
var g_intFailed = 0;

var arrFiles = [];
['js', 'tests', 'node'].forEach(function(strDir_a)
{
	g_fs.readdirSync(g_path.join(g_strRootDir, strDir_a)).forEach(function(strFile_a)
	{
		if (/\.js$/.test(strFile_a))
		{
			arrFiles.push(g_path.join(strDir_a, strFile_a));
		}
	});
});

// acorn accepts function declarations inside blocks (a browser extension), ES5 does not
function findBlockFunctions(objNode_a, blnInBlock_a, arrFound_a)
{
	var strKey = '';
	var varChild = null;
	var intI = 0;

	if (objNode_a && (typeof objNode_a.type === 'string'))
	{
		if ((objNode_a.type === 'FunctionDeclaration') && blnInBlock_a)
		{
			arrFound_a.push('line ' + objNode_a.loc.start.line + ': function ' + objNode_a.id.name + ' declared inside a block');
		}

		for (strKey in objNode_a)
		{
			if (objNode_a.hasOwnProperty(strKey) && (strKey !== 'loc'))
			{
				varChild = objNode_a[strKey];
				if (Array.isArray(varChild))
				{
					for (intI = 0; intI < varChild.length; intI++)
					{
						// direct children of a program or function body are allowed, anything in another block is not
						findBlockFunctions(varChild[intI], (objNode_a.type === 'BlockStatement') || (objNode_a.type === 'SwitchCase'), arrFound_a);
					}
				}
				else if (varChild && (typeof varChild.type === 'string'))
				{
					findBlockFunctions(varChild, false, arrFound_a);
				}
			}
		}
	}
}

// marks function bodies so their direct statements are not treated as nested blocks
function markFunctionBodies(objNode_a)
{
	var strKey = '';
	var varChild = null;
	var intI = 0;

	if (objNode_a && (typeof objNode_a.type === 'string'))
	{
		if (((objNode_a.type === 'FunctionDeclaration') || (objNode_a.type === 'FunctionExpression')) && objNode_a.body)
		{
			objNode_a.body.type = 'FunctionBody';
		}

		for (strKey in objNode_a)
		{
			if (objNode_a.hasOwnProperty(strKey) && (strKey !== 'loc'))
			{
				varChild = objNode_a[strKey];
				if (Array.isArray(varChild))
				{
					for (intI = 0; intI < varChild.length; intI++)
					{
						markFunctionBodies(varChild[intI]);
					}
				}
				else
				{
					markFunctionBodies(varChild);
				}
			}
		}
	}
}

console.log('ES5');

arrFiles.sort().forEach(function(strFile_a)
{
	var strError = '';
	try
	{
		var objAST = g_acorn.parse(g_fs.readFileSync(g_path.join(g_strRootDir, strFile_a), 'utf8'), { ecmaVersion: 5, sourceType: 'script', locations: true });
		var arrFound = [];
		markFunctionBodies(objAST);
		findBlockFunctions(objAST, false, arrFound);
		strError = '';
	}
	catch (objException_a)
	{
		strError = objException_a.message;
	}

	if (strError.length === 0)
	{
		g_intPassed++;
		console.log('  PASS  ' + strFile_a);
	}
	else
	{
		g_intFailed++;
		console.log('  FAIL  ' + strFile_a);
		console.log('        ' + strError);
	}
});

console.log('\n' + g_intPassed + ' passed, ' + g_intFailed + ' failed');
process.exitCode = (g_intFailed > 0) ? 1 : 0;
