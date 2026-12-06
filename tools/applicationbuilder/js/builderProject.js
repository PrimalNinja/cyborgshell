// js/builderProject.js
// The built-in project: the Application Builder's own metadata (the DEVELOPER layer) plus the sample MAIN application.
// Generated from project/builder.cdp.json - edit the project in the designer and export, not this file.
// (c) 2026 Cyborg Unicorn Pty Ltd.

var g_objBuilderProject = {
	"version": 1,
	"name": "builder",
	"description": "The Application Builder's own metadata: the builder layer (DEVELOPER menu) and a sample application layer (MAIN menu, with a Tests submenu)",
	"saved": "",
	"types": {
		"entity": {
			"default-entityoperation": {
				"code": "DEFAULT-ENTITYOPERATION",
				"sections": [
					{
						"id": "9ba5d24f-dd6e-435f-98d3-1e7aad3ba7f0",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "efd2e2a2-5948-497f-bf1b-f6cc24e69d80",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000001",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITY",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000002",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "13",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000003",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITY",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000004",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000005",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "5dcb780d-143c-4a21-bf5d-e9dcb269aeee",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "4c364be4-2e45-4c17-8b05-43dd878a6d25",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "a1b2c3d4-0002-0001-0001-000000000001",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "13",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "66c32d3c-e39d-4e02-a5b8-280bc059cc6a",
						"caption": "Entity Details",
						"visible": true,
						"containers": [
							{
								"id": "f25a6ced-ee01-4c35-8734-344b723dfa98",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Entity Details",
								"caption": "Entity Details",
								"children": [
									{
										"id": "169c6e1f-616c-4404-aafc-20abe6251edd",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "DEFAULT-ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "1eda9d12-8a74-4926-8dc6-97627fcc8f62",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "402b3fe7-e640-4257-8b8a-915e74936938",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "66c32d3c-e39d-4e02-a5b8-280bc059cc6b",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"classes": "",
								"visible": true,
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"entity": {
				"code": "ENTITY",
				"sections": [
					{
						"id": "9ba5d24f-dd6e-435f-98d3-1e7aad3ba7f0",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "efd2e2a2-5948-497f-bf1b-f6cc24e69d80",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000001",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITY",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000002",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "13",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000003",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITY",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000004",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000005",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "5dcb780d-143c-4a21-bf5d-e9dcb269aeee",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "4c364be4-2e45-4c17-8b05-43dd878a6d25",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "a1b2c3d4-0002-0001-0001-000000000001",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "20",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "66c32d3c-e39d-4e02-a5b8-280bc059cc6a",
						"caption": "Entity Details",
						"visible": true,
						"containers": [
							{
								"id": "f25a6ced-ee01-4c35-8734-344b723dfa98",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Entity Details",
								"caption": "Entity Details",
								"children": [
									{
										"id": "169c6e1f-616c-4404-aafc-20abe6251edd",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITY",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "1eda9d12-8a74-4926-8dc6-97627fcc8f62",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "402b3fe7-e640-4257-8b8a-915e74936938",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "66c32d3c-e39d-4e02-a5b8-280bc059cc6b",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"classes": "",
								"visible": true,
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"entityoperation": {
				"code": "ENTITYOPERATION",
				"sections": [
					{
						"id": "9ba5d24f-dd6e-435f-98d3-1e7aad3ba7f0",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "efd2e2a2-5948-497f-bf1b-f6cc24e69d80",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000001",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITY",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000002",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "13",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000003",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITY",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000004",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000005",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "5dcb780d-143c-4a21-bf5d-e9dcb269aeee",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "4c364be4-2e45-4c17-8b05-43dd878a6d25",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "a1b2c3d4-0002-0001-0001-000000000001",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "13",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "66c32d3c-e39d-4e02-a5b8-280bc059cc6a",
						"caption": "Entity Details",
						"visible": true,
						"containers": [
							{
								"id": "f25a6ced-ee01-4c35-8734-344b723dfa98",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Entity Details",
								"caption": "Entity Details",
								"children": [
									{
										"id": "169c6e1f-616c-4404-aafc-20abe6251edd",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "1eda9d12-8a74-4926-8dc6-97627fcc8f62",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "402b3fe7-e640-4257-8b8a-915e74936938",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "66c32d3c-e39d-4e02-a5b8-280bc059cc6b",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"classes": "",
								"visible": true,
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"formlayout": {
				"code": "FORMLAYOUT",
				"sections": [
					{
						"id": "9ba5d24f-dd6e-435f-98d3-1e7aad3ba7f0",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "efd2e2a2-5948-497f-bf1b-f6cc24e69d80",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000001",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITY",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000002",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "13",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000003",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITY",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000004",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000005",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "5dcb780d-143c-4a21-bf5d-e9dcb269aeee",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "4c364be4-2e45-4c17-8b05-43dd878a6d25",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "a1b2c3d4-0002-0001-0001-000000000001",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "13",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "66c32d3c-e39d-4e02-a5b8-280bc059cc6a",
						"caption": "Entity Details",
						"visible": true,
						"containers": [
							{
								"id": "f25a6ced-ee01-4c35-8734-344b723dfa98",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Entity Details",
								"caption": "Entity Details",
								"children": [
									{
										"id": "169c6e1f-616c-4404-aafc-20abe6251edd",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "FORMLAYOUT",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "1eda9d12-8a74-4926-8dc6-97627fcc8f62",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Form Layout",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "402b3fe7-e640-4257-8b8a-915e74936938",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "66c32d3c-e39d-4e02-a5b8-280bc059cc6b",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"classes": "",
								"visible": true,
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"usersettings": {
				"code": "USERSETTINGS",
				"sections": [
					{
						"id": "9ba5d24f-dd6e-435f-98d3-1e7aad3ba7f0",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "efd2e2a2-5948-497f-bf1b-f6cc24e69d80",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000001",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITY",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000002",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "13",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000003",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITY",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000004",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000005",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "5dcb780d-143c-4a21-bf5d-e9dcb269aeee",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "4c364be4-2e45-4c17-8b05-43dd878a6d25",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "a1b2c3d4-0002-0001-0001-000000000001",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "9",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "66c32d3c-e39d-4e02-a5b8-280bc059cc6a",
						"caption": "Entity Details",
						"visible": true,
						"containers": [
							{
								"id": "f25a6ced-ee01-4c35-8734-344b723dfa98",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Entity Details",
								"caption": "Entity Details",
								"children": [
									{
										"id": "169c6e1f-616c-4404-aafc-20abe6251edd",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "USERSETTINGS",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "1eda9d12-8a74-4926-8dc6-97627fcc8f62",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "User Settings",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "402b3fe7-e640-4257-8b8a-915e74936938",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "66c32d3c-e39d-4e02-a5b8-280bc059cc6b",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"classes": "",
								"visible": true,
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"menuoperation": {
				"code": "MENUOPERATION",
				"sections": [
					{
						"id": "section-92372d6b-9f9d-4d90-943f-cd87584dbf89",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-42152122-df3f-4199-a4a0-bfc4c7254f8c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-2b4bdb1b-41af-4fa7-8143-949f8ac968be",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"value": "ENTITY",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-1121e7f0-91bc-4e64-916b-755b787324ae",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"value": "13",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-55383212-df3a-4da8-9427-69b6e9eaf4c9",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "ENTITY",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-5cfae8e5-defa-4461-91a1-f7972f7e7079",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Entity",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-c68fa758-f950-46c6-ab67-0e29d00090c5",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-257a95da-6df5-4a02-a191-f31931f75810",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-a40a85ab-87c3-4ad0-bd3e-1870753977e7",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-116fca44-6a9d-42f6-8447-452a501a68d6",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-12bdb631-c483-4749-9ca9-3bb7f6c1e952",
						"caption": "Entity Details",
						"visible": true,
						"containers": [
							{
								"id": "container-3c739bc4-5462-49b5-8dc1-edf3ee39df0a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Entity Details",
								"caption": "Entity Details",
								"children": [
									{
										"id": "field-1db2a87d-9e2e-4a64-8167-e98d4cff521a",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-37f810da-9b28-4443-9264-adfca153ea2e",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Menu Operation",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-ebf4d4ae-9ab0-45a2-9858-167f692cac34",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-86e10de5-675c-48d1-8e17-1744d55fcf51",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "Written by the Menu Designer: one record per menu item (menuoperation/<MENU>--<ITEM>), what a permission is granted against. Edit permissions here or on the item; structure in the menu layout.",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"classes": "",
								"visible": true,
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			}
		},
		"entitylister": {
			"default-entityoperation": {
				"code": "DEFAULT-ENTITYOPERATION",
				"title": "Entity Operations",
				"rowid": "FORMDATA.CODE",
				"fields": [
					{
						"code": "FORMDATA.CODE",
						"caption": "Code",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMDATA.DESCRIPTION",
						"caption": "Description",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMDATA.ORDER",
						"caption": "Order",
						"type": "NUMBER",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMDATA.ISENABLED",
						"caption": "Enabled",
						"type": "BOOLEAN",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMHEADER.FORMVERSION",
						"caption": "Form Ver",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "DATAHEADER.DATAVERSION",
						"caption": "Data Ver",
						"type": "STRING",
						"visible": true,
						"sortable": true
					}
				]
			},
			"entity": {
				"code": "ENTITY",
				"title": "Entities",
				"rowid": "FORMDATA.CODE",
				"fields": [
					{
						"code": "FORMDATA.CODE",
						"caption": "Code",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMDATA.DESCRIPTION",
						"caption": "Description",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMDATA.ISENABLED",
						"caption": "Enabled",
						"type": "BOOLEAN",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMDATA.NOTES",
						"caption": "Notes",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMHEADER.FORMVERSION",
						"caption": "Form Ver",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "DATAHEADER.DATAVERSION",
						"caption": "Data Ver",
						"type": "STRING",
						"visible": true,
						"sortable": true
					}
				]
			},
			"entityoperation": {
				"code": "ENTITYOPERATION",
				"title": "Entity Operations",
				"rowid": "FORMDATA.CODE",
				"fields": [
					{
						"code": "FORMDATA.CODE",
						"caption": "Code",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMDATA.DESCRIPTION",
						"caption": "Description",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMDATA.ORDER",
						"caption": "Order",
						"type": "NUMBER",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMDATA.ISENABLED",
						"caption": "Enabled",
						"type": "BOOLEAN",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMHEADER.FORMVERSION",
						"caption": "Form Ver",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "DATAHEADER.DATAVERSION",
						"caption": "Data Ver",
						"type": "STRING",
						"visible": true,
						"sortable": true
					}
				]
			},
			"menuoperation": {
				"code": "MENUOPERATION",
				"title": "Menu Operations",
				"rowid": "FORMDATA.CODE",
				"fields": [
					{
						"code": "FORMDATA.CODE",
						"caption": "Code",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMDATA.CAPTION",
						"caption": "Caption",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMDATA.MENU",
						"caption": "Menu",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMDATA.SUBMENU",
						"caption": "In",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMDATA.ORDER",
						"caption": "Order",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMDATA.ACTION",
						"caption": "Action",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMDATA.PERMISSIONS",
						"caption": "Permissions",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMDATA.ISENABLED",
						"caption": "Enabled",
						"type": "BOOLEAN",
						"visible": true,
						"sortable": true
					}
				]
			}
		},
		"entityoperation": {
			"default-entityoperation--add": {
				"code": "ADD",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ADD",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "Add",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Add",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "11",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": false,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "ADD",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"default-entityoperation--delete": {
				"code": "DELETE",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "DELETE",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "Delete",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Delete",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "14",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "DELETE",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"default-entityoperation--edit": {
				"code": "EDIT",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "EDIT",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "Edit",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Edit",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "12",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "EDIT",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"default-entityoperation--view": {
				"code": "VIEW",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "VIEW",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "View",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "View",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "13",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "VIEW",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"entity--add": {
				"code": "ADD",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "6",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ADD",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "Add",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Add",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "11",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": false,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "ADD",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"entity--code": {
				"code": "CODE",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "2",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "CODE",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "Code",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Code",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "14",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "EDITCODE",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"entity--delete": {
				"code": "DELETE",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "6",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "DELETE",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "Delete",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Delete",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "15",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "DELETE",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"entity--edit": {
				"code": "EDIT",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "EDIT",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "Edit",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Edit",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "12",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "EDIT",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"entity--listoperations": {
				"code": "LISTOPERATIONS",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "7",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "LISTOPERATIONS",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "List Operations",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "List Operations",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "1",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "ENTITYLISTER",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "{\n\t\"type\": \"ENTITYLISTER\",\n\t\"entity\": \"ENTITYOPERATION\"\n}",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"entity--view": {
				"code": "VIEW",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "VIEW",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "View",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "View",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "13",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "VIEW",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"entityoperation--add": {
				"code": "ADD",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ADD",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "Add",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Add",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "11",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": false,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "ADD",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"entityoperation--delete": {
				"code": "DELETE",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "DELETE",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "Delete",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Delete",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "14",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "DELETE",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"entityoperation--edit": {
				"code": "EDIT",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "EDIT",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "Edit",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Edit",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "12",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "EDIT",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"entityoperation--view": {
				"code": "VIEW",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "VIEW",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "View",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "View",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "13",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "VIEW",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"formlayout--add": {
				"code": "ADD",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ADD",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "Add",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Add",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "11",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": false,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "ADD",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"formlayout--delete": {
				"code": "DELETE",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "DELETE",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "Delete",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Delete",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "14",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "DELETE",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"formlayout--edit": {
				"code": "EDIT",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "EDIT",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "Edit",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Edit",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "12",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "EDIT",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"formlayout--view": {
				"code": "VIEW",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "VIEW",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "View",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "View",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "13",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "VIEW",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"menulayout--add": {
				"code": "ADD",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ADD",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "Add",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Add",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "11",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": false,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "ADD",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"menulayout--edit": {
				"code": "EDIT",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "EDIT",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "Edit",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Edit",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "12",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "EDIT",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"menulayout--delete": {
				"code": "DELETE",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "DELETE",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "Delete",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Delete",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "14",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "DELETE",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"formlayout--code": {
				"code": "CODE",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "CODE",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "5",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "CODE",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "Code",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Code behind the form",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "13",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "CODE",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "Opens the layout's code-behind (code/<LAYOUT>--FORM) in the code editor",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"menuoperation--edit": {
				"code": "EDIT",
				"sections": [
					{
						"id": "section-55ecfc95-c01a-4259-899d-0e659eb69833",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-57111dc1-75b7-4f1b-ba8d-f52aa0dd1883",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-6934cd4c-5ae1-4a4a-afc4-b4b014186fe7",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"value": "ENTITYOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-ff7e8e3e-36ad-483d-8780-cf963eff5af5",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"value": "15",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-5a6a7db7-84fe-4f1a-873e-93e3642e521c",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "ENTITYOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9d0f20f7-5f04-4617-ba28-4ce5140644f5",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Entity Operation",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-45b95ed6-89a0-478f-81ff-dc2dc3b7b442",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-2b01b8b5-43d9-438d-9488-904f3e67eee1",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-499e12c4-53f3-4f75-81ba-0f88d34bb2bd",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-36d7cd93-b703-47ac-8c2f-c9023fe02108",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"value": "5",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-3c9822bf-eafc-44e6-b90b-523e21a5a195",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-e378abb2-1924-40a3-b974-f55e48d41530",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-2f194f24-11c9-4b39-9ab8-0b63ead7d12f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "EDIT",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-68f062db-1fb6-4681-ba45-f3cf5fb139a1",
										"type": "textbox",
										"caption": "Caption",
										"label": "Caption",
										"name": "CAPTION",
										"value": "Edit",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-fc91801c-f115-4583-b49d-166f97729ff6",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Edit",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-6893cbfb-26e1-4a4e-af8b-63cd98991c9b",
										"type": "number",
										"caption": "Order",
										"label": "Order",
										"name": "ORDER",
										"value": "12",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-27204dd3-60c3-4f90-a414-65700aa5cd2e",
										"type": "checkbox",
										"caption": "Requires Selection",
										"label": "Requires Selection",
										"name": "REQUIRESSELECTION",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-3c0ad399-c6fd-4507-b266-3a87e42491e8",
										"type": "textbox",
										"caption": "Command",
										"label": "Command",
										"name": "COMMAND",
										"value": "EDIT",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-b33abd36-a2a3-4c4a-bf2c-ab5102cba795",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"label": "Parameters",
										"name": "PARAMETERS",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-5bda043a-fe54-46f1-9c62-b25bddd57480",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-ad636fc3-57ab-4fb2-a1eb-29a8a33a5b67",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"menuoperation--view": {
				"code": "VIEW",
				"sections": [
					{
						"id": "section-7ca31837-9e5c-4d19-8ff5-8bc2bca6e8e3",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-77436629-e948-4000-b3e4-0ca91294b0e6",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49d57078-7ebd-46df-8e24-cca6756d2abe",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"value": "ENTITYOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-477c3e82-87ce-4d98-8c02-109e8a6ab61e",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"value": "15",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-fdf1788d-55ef-4692-9ae0-d0d5c7a39e7a",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "ENTITYOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-2f5ec63d-331c-49b3-ae64-bace2db87f6e",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Entity Operation",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-21e139a6-c636-4720-a98e-f4e85f048fee",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-67ed54e4-8d08-4fab-abc6-688a92f9fbb1",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-b1df35f6-71c0-408c-ad5a-6b7a21c9505b",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-0b54e5d4-9a64-4d9b-b7e3-18ac22b29599",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"value": "5",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-6ca3df5b-d4da-4cf4-8561-9f51e9c84475",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-7394909a-c41e-46ac-9ef4-3e36eb8af539",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-365bd683-f516-4bc0-950e-987642f6ef98",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "VIEW",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-30a54e5b-11a3-4414-91b0-0b8219b74d07",
										"type": "textbox",
										"caption": "Caption",
										"label": "Caption",
										"name": "CAPTION",
										"value": "View",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-cb778fe1-9fd2-40e5-aa47-d76eb52ac890",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "View",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9a10bcac-559a-463a-a2a2-90731f67299e",
										"type": "number",
										"caption": "Order",
										"label": "Order",
										"name": "ORDER",
										"value": "13",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-77737a99-2398-43d3-9d86-437923a81abe",
										"type": "checkbox",
										"caption": "Requires Selection",
										"label": "Requires Selection",
										"name": "REQUIRESSELECTION",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-eaa14cfd-771f-4741-b086-f4ca0086c380",
										"type": "textbox",
										"caption": "Command",
										"label": "Command",
										"name": "COMMAND",
										"value": "VIEW",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-376edde7-4ef0-4f27-b5cb-6438f6b94d54",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"label": "Parameters",
										"name": "PARAMETERS",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-d86ca4e4-ff9b-4df1-938b-5871711a1f69",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-b1c7f989-9308-4eb7-9c36-5907df827ce2",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"menuoperation--delete": {
				"code": "DELETE",
				"sections": [
					{
						"id": "section-b48b0e32-14fe-4618-82db-7a13d642e996",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-7640e550-a747-4cff-8487-5d541729067b",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-89d36b8c-6cb5-4772-a7aa-ada448109087",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"value": "ENTITYOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-6dcb2b4e-238d-49cf-93ee-e48e5129b84e",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"value": "15",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-01e09b92-3b27-427a-aecb-835f809d6366",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "ENTITYOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9633aaad-2ba3-46c9-bcc5-d2fc6dcd0bb8",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Entity Operation",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-80ee8869-2cc9-48fc-b75e-dbd7a9ea1572",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-1b5e765f-4fdd-4438-9069-b73e91b2cddf",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-18f6d699-2936-4797-bab2-11712f7a4f8f",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-b8c11a2b-33df-427e-b3ca-5ac20186dea6",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"value": "5",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-ae5f40bf-59a3-4d79-9708-a29ce8c230f1",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-ff79df30-2a25-488a-ac9a-082eaed494ba",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-2711b8b4-2ee6-4587-a35b-4215c476ab04",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "DELETE",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-dbc5364c-fc2c-4748-96b7-747cedd7bde0",
										"type": "textbox",
										"caption": "Caption",
										"label": "Caption",
										"name": "CAPTION",
										"value": "Delete",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-d1540351-0484-4724-80d3-339189173374",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Delete",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-f3547637-597f-411c-a3e0-18e5fcf254ac",
										"type": "number",
										"caption": "Order",
										"label": "Order",
										"name": "ORDER",
										"value": "14",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-f51ed1d2-e094-4c94-ace0-867631cd974b",
										"type": "checkbox",
										"caption": "Requires Selection",
										"label": "Requires Selection",
										"name": "REQUIRESSELECTION",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-d42fff0d-3144-467a-8018-028bd5e9c5b4",
										"type": "textbox",
										"caption": "Command",
										"label": "Command",
										"name": "COMMAND",
										"value": "DELETE",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-e5c2a643-797e-4952-b84c-50aaef46712e",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"label": "Parameters",
										"name": "PARAMETERS",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-235b7466-a2d5-4bac-bf77-49207b02a00f",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-8642612e-f63f-4837-8a4b-792391fef1bf",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			}
		},
		"formlayout": {
			"entity": {
				"code": "entity",
				"sections": [
					{
						"id": "9ba5d24f-dd6e-435f-98d3-1e7aad3ba7f0",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "efd2e2a2-5948-497f-bf1b-f6cc24e69d80",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000001",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITY",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000002",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "13",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000003",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITY",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000004",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "a1b2c3d4-0001-0001-0001-000000000005",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "5dcb780d-143c-4a21-bf5d-e9dcb269aeee",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "4c364be4-2e45-4c17-8b05-43dd878a6d25",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "a1b2c3d4-0002-0001-0001-000000000001",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "2",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "66c32d3c-e39d-4e02-a5b8-280bc059cc6a",
						"caption": "Entity Details",
						"visible": true,
						"containers": [
							{
								"id": "f25a6ced-ee01-4c35-8734-344b723dfa98",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Entity Details",
								"caption": "Entity Details",
								"children": [
									{
										"id": "169c6e1f-616c-4404-aafc-20abe6251edd",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "1eda9d12-8a74-4926-8dc6-97627fcc8f62",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "402b3fe7-e640-4257-8b8a-915e74936938",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "66c32d3c-e39d-4e02-a5b8-280bc059cc6b",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"classes": "",
								"visible": true,
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"entityoperation": {
				"code": "entityoperation",
				"sections": [
					{
						"id": "section-369ba845-195b-4b97-a3a9-9da2c452a8ca",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-578646ae-b740-46df-bf86-7fe2a3e3dd7c",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-49dcb373-92e8-4788-8b24-6b61ba4a9a3b",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7028027f-8cc7-44eb-84e8-7c870be4d6f7",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "15",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-10274b89-22fe-4adf-b351-cbf9f709978f",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "ENTITYOPERATION",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-05f21702-6ce0-4eee-8076-e0b593517b86",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "Entity Operation",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-52b24945-8b01-478d-99ec-2a8d8d6a405c",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-b2ad214f-5ff1-4b96-868b-22dd4bf8e20f",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-f410deb1-d583-4eb4-a082-02611b56a154",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-062d6edf-dff2-42da-9e96-85f91c045a0f",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "1",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-5b4fea20-0db9-464f-bec1-1219a5559308",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-07c5c495-41b0-4562-9256-d6faa9b19f1a",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-a8f7b87e-a1a1-4c3b-9541-3ab22429098e",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-44647334-32e4-48ae-82e1-4e4093060346",
										"type": "textbox",
										"caption": "Caption",
										"container": false,
										"name": "CAPTION",
										"label": "Caption",
										"classes": "",
										"value": "",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-4c4c4b30-5e2d-4642-819c-307d12d855ec",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-3c4c3877-91e8-4a25-ad6c-f88be200253c",
										"type": "number",
										"caption": "Order",
										"container": false,
										"name": "ORDER",
										"label": "Order",
										"classes": "",
										"value": "",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-848ae197-30fe-4fd2-8244-59d632f4e62c",
										"type": "checkbox",
										"caption": "Requires Selection?",
										"container": false,
										"visible": true,
										"name": "REQUIRESSELECTION",
										"label": "Requires Selection?",
										"classes": "",
										"value": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-083c196e-e5e5-4b9e-94c3-a74bbf0117cb",
										"type": "textbox",
										"caption": "Command",
										"container": false,
										"name": "COMMAND",
										"label": "",
										"classes": "",
										"value": "",
										"required": true,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-bd605589-e3a0-4572-a10a-367dbc709982",
										"type": "multilinetextbox",
										"caption": "Parameters",
										"container": false,
										"name": "PARAMETERS",
										"label": "Parameters",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-112b1f58-fe12-4a8f-9673-e23a43a0e762",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-4a4e8d21-9ee7-41ab-b637-53eb44b5538e",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"usersettings": {
				"code": "usersettings",
				"sections": [
					{
						"id": "section-bcfcded6-b4ac-4cf1-80b9-a8e0a7c78d58",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-80974be8-aec0-4ac2-bdb3-1da02bb7efc5",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-3e5ebbe1-3249-49d9-9d05-e4d710215a1e",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "USERSETTINGS",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-5d5c83f6-dbe1-48ff-8cc5-cabc4f7a5644",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "24",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-1eccfd81-2a57-4763-95d4-17e28f3d3cc5",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "USERSETTINGS",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7601f573-86c9-4751-b383-b7634245ec35",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "User Settings",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-dd19f092-16d1-44af-8d70-b10767687572",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"classes": "",
								"visible": true,
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-59692b21-81cb-4b4c-a8ac-320f4319cbec",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-729c15e3-eff7-4d98-86e2-3a225a7a62b9",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-14f3203d-81f1-4b9e-ac59-c2fc71b4e544",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "1",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-2ac514b9-ec47-4006-90fa-fe58cae576f6",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-d0f28d82-f8cf-4355-9f7e-253700654c45",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-22f2145f-eaf6-45c9-b9ed-bba29d4d9264",
										"type": "textbox",
										"caption": "Code",
										"container": false,
										"name": "CODE",
										"label": "Code",
										"classes": "",
										"value": "USERSETTINGS",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": false
									},
									{
										"id": "field-dd35ebd4-e8d5-4d9a-8ca6-dc91047179b6",
										"type": "textbox",
										"caption": "User Name",
										"container": false,
										"name": "USERNAME",
										"label": "User Name",
										"classes": "",
										"value": "",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-39da58af-45a3-410d-bb8b-48bdc4ac6013",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"menuoperation": {
				"code": "menuoperation",
				"sections": [
					{
						"id": "section-b0298767-34eb-41f2-b42b-a091a6c8c019",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-bc2511f2-70b4-4173-a776-d09c51053436",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-1e02120e-3ca5-44e8-8289-42ad1b1932de",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-8313f077-983f-4813-83a7-7cb228545869",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-39758445-b02d-4757-9be6-b5be71fea2d4",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-d33efd62-9385-49d7-8082-f4206e641398",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Menu Operation",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-1f3c4aaa-b4d2-4284-b623-b4d035fd2306",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-810efc56-8c2b-4590-98fe-e87055a80250",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-66c1e1e8-b05c-476f-82ab-0170304fdb1c",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-30de152b-187f-4c0e-a4e7-e310d84e1386",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-22f9e003-f870-4359-8787-9ff64c072701",
						"caption": "Menu Operation",
						"visible": true,
						"containers": [
							{
								"id": "container-a0e8d9ea-4340-48ba-94e1-49e1ba14c860",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Menu Operation",
								"caption": "Menu Operation",
								"children": [
									{
										"id": "field-0584c8fe-f68d-4bb6-9c93-c29ed930553c",
										"type": "textbox",
										"caption": "Code (the item name)",
										"label": "Code (the item name)",
										"name": "CODE",
										"value": "",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-66220cf9-37d9-44bb-90e8-5b22264fa6c5",
										"type": "textbox",
										"caption": "Caption",
										"label": "Caption",
										"name": "CAPTION",
										"value": "",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-303bb038-80f7-400d-bd5a-8f7bc583819b",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-ade7c4b2-c98b-4c84-803f-f9a05c73c0a9",
										"type": "textbox",
										"caption": "Menu",
										"label": "Menu",
										"name": "MENU",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9fb681b7-7222-428e-9ae4-7604c7df12a6",
										"type": "textbox",
										"caption": "In (Top level = MENUITEMS)",
										"label": "In (Top level = MENUITEMS)",
										"name": "SUBMENU",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-dec4b833-562d-4a8a-ab22-6d346fab2767",
										"type": "number",
										"caption": "Order",
										"label": "Order",
										"name": "ORDER",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-a4a3063d-775c-44a6-9b10-5cba5be944aa",
										"type": "textbox",
										"caption": "Action",
										"label": "Action",
										"name": "ACTION",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7487da0e-5beb-4637-ba25-0def18fd9817",
										"type": "multilinetextbox",
										"caption": "Action Data (JSON)",
										"label": "Action Data (JSON)",
										"name": "ACTIONDATA",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9e0c1069-5139-4005-b60c-e6fa183149c4",
										"type": "textbox",
										"caption": "Permissions (comma separated)",
										"label": "Permissions (comma separated)",
										"name": "PERMISSIONS",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-b8bd49c3-117c-4946-9442-6f32ba34f71e",
										"type": "textbox",
										"caption": "Icon",
										"label": "Icon",
										"name": "ICON",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-e1f2f696-4788-4a53-b8dd-5a50b8bd23bd",
										"type": "textbox",
										"caption": "Tool Tip",
										"label": "Tool Tip",
										"name": "TIP",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-59e06114-00df-4a3d-ad6c-f7f10f719425",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-811012d2-ee7f-458f-be9f-71785a84adfb",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			}
		},
		"layoutlister": {
			"formlayout": {
				"code": "FORMLAYOUT",
				"title": "Form Layouts",
				"rowid": "FORMHEADER.CODE",
				"fields": [
					{
						"code": "FORMHEADER.CODE",
						"caption": "Code",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMHEADER.DESCRIPTION",
						"caption": "Description",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMHEADER.ISENABLED",
						"caption": "Enabled",
						"type": "BOOLEAN",
						"visible": true,
						"sortable": true
					},
					{
						"code": "FORMHEADER.FORMVERSION",
						"caption": "Form Ver",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "DATAHEADER.DATAVERSION",
						"caption": "Data Ver",
						"type": "STRING",
						"visible": true,
						"sortable": true
					}
				]
			},
			"menulayout": {
				"code": "MENULAYOUT",
				"title": "Menus",
				"rowid": "MENUHEADER.CODE",
				"fields": [
					{
						"code": "MENUHEADER.CODE",
						"caption": "Code",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "MENUHEADER.DESCRIPTION",
						"caption": "Description",
						"type": "STRING",
						"visible": true,
						"sortable": true
					},
					{
						"code": "MENUHEADER.ISENABLED",
						"caption": "Enabled",
						"type": "BOOLEAN",
						"visible": true,
						"sortable": true
					}
				]
			}
		},
		"menulayout": {
			"developer": {
				"code": "developer",
				"sections": [
					{
						"id": "section-d79df094-cb94-4b98-a1d0-c38e35b3e8c6",
						"caption": "Menu Header",
						"visible": false,
						"containers": [
							{
								"id": "container-d58f8262-d808-4a20-82c6-b2622d48e3fa",
								"type": "verticalcontainer",
								"name": "MENUHEADER",
								"label": "Menu Header",
								"caption": "Menu Header",
								"children": [
									{
										"id": "field-8866a457-9f57-458d-b40d-467854d0b3ee",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "DEVELOPER",
										"required": true,
										"container": false,
										"metadata": ""
									},
									{
										"id": "field-666f1140-a378-469f-b41e-c0dbdab8d581",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Developer",
										"container": false,
										"metadata": ""
									},
									{
										"id": "field-5a6c9a06-11ef-483f-ab48-a3003ae6744f",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"metadata": ""
									}
								]
							}
						]
					},
					{
						"id": "section-b0b0a985-68ee-4631-8fc4-8cf3526b218c",
						"caption": "Menu",
						"visible": true,
						"containers": [
							{
								"id": "container-3fb87814-b4d3-4541-9262-5c9dbad657a7",
								"type": "verticalcontainer",
								"name": "MENUITEMS",
								"label": "Top level",
								"caption": "Top level",
								"children": [
									{
										"id": "field-f20e2e5c-b427-4a24-9c08-6eb0604e8391",
										"type": "menuitem",
										"caption": "Entities",
										"name": "ENTITY",
										"action": "ENTITYLISTER",
										"actiondata": "{\n\ttype: 'ENTITYLISTER',\n\tentity: 'ENTITY'\n}",
										"permissions": "",
										"icon": "",
										"tip": "List the entities",
										"isenabled": true,
										"container": false,
										"metadata": ""
									},
									{
										"id": "field-f634003b-9701-4191-8650-11e2d934f2ad",
										"type": "menuitem",
										"caption": "Form Layouts",
										"name": "FORMLAYOUT",
										"action": "LAYOUTLISTER",
										"actiondata": "{\n\ttype: 'LAYOUTLISTER',\n\tsubtype: 'FORMLAYOUT',\n\tdesigner: 'frmFormDesigner'\n}",
										"permissions": "",
										"icon": "",
										"tip": "List the form layouts",
										"isenabled": true,
										"container": false,
										"metadata": ""
									},
									{
										"id": "field-b60eb265-fc22-4da0-a820-c84ade58767b",
										"type": "menuitem",
										"caption": "Menus",
										"name": "MENULAYOUT",
										"action": "LAYOUTLISTER",
										"actiondata": "{\n\ttype: 'LAYOUTLISTER',\n\tsubtype: 'MENULAYOUT',\n\tdesigner: 'frmMenuDesigner'\n}",
										"permissions": "",
										"icon": "",
										"tip": "List the menus",
										"isenabled": true,
										"container": false,
										"metadata": ""
									},
									{
										"id": "field-37022bff-8749-45a3-a2b9-2991de284b88",
										"type": "menuitem",
										"caption": "Project",
										"name": "PROJECT",
										"action": "OPENFORM",
										"actiondata": "{\n\tform: 'frmProject'\n}",
										"permissions": "",
										"icon": "",
										"tip": "Load, save and create projects",
										"isenabled": true,
										"container": false,
										"metadata": ""
									},
									{
										"id": "field-6665e9c2-df64-4e3d-9972-a41b076eb639",
										"type": "menuitem",
										"caption": "Build",
										"name": "BUILD",
										"action": "OPENFORM",
										"actiondata": "{\n\tform: 'frmBuild'\n}",
										"permissions": "",
										"icon": "",
										"tip": "Build the application into a package",
										"isenabled": true,
										"container": false,
										"metadata": ""
									}
								],
								"locked": true
							}
						]
					}
				]
			},
			"main": {
				"code": "main",
				"sections": [
					{
						"id": "section-3283061a-9e51-429a-8945-ccde68797a81",
						"caption": "Menu Header",
						"visible": false,
						"containers": [
							{
								"id": "container-93614c83-9683-488b-8638-6dd04126744e",
								"type": "verticalcontainer",
								"name": "MENUHEADER",
								"label": "Menu Header",
								"caption": "Menu Header",
								"children": [
									{
										"id": "field-fcf593f1-7bb8-44b8-aaeb-0b6b8a62f169",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "MAIN",
										"required": true,
										"container": false,
										"metadata": ""
									},
									{
										"id": "field-16454100-13b2-4c32-b91a-4daa7527a9f0",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Main",
										"container": false,
										"metadata": ""
									},
									{
										"id": "field-27117ac4-64ba-472e-bc44-d8fe8fb5a41e",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"metadata": ""
									}
								]
							}
						]
					},
					{
						"id": "section-2fdc528a-ab74-4362-a288-06fe77e39729",
						"caption": "Menu",
						"visible": true,
						"containers": [
							{
								"id": "container-c175e523-4a19-4f05-8610-a6a7f588cd21",
								"type": "verticalcontainer",
								"name": "MENUITEMS",
								"label": "Top level",
								"caption": "Top level",
								"children": [
									{
										"id": "field-82e5ae3c-725a-4455-8f94-754c2d818b87",
										"type": "menuitem",
										"caption": "User Settings",
										"name": "USERSETTINGS",
										"action": "OPENENTITYFORM",
										"actiondata": "{\n    entity: 'USERSETTINGS',\n    code: 'USERSETTINGS',\n    mode: 'EDIT'\n}",
										"permissions": "",
										"icon": "",
										"tip": "Edit the user settings",
										"isenabled": true,
										"container": false,
										"metadata": ""
									},
									{
										"id": "field-e364e94e-caa0-4905-a6fe-ba2e69d13d0f",
										"type": "menuitem",
										"caption": "Tests",
										"name": "TESTS",
										"action": "SUBMENU",
										"actiondata": "{\n\tsubmenu: 'TESTS'\n}",
										"permissions": "",
										"icon": "",
										"tip": "Test listers",
										"isenabled": true,
										"container": false,
										"metadata": ""
									}
								],
								"locked": true
							},
							{
								"id": "container-06f0f8b8-b3a2-4790-85af-6d23099b765e",
								"type": "verticalcontainer",
								"name": "TESTS",
								"label": "Tests",
								"caption": "Tests",
								"children": [
									{
										"id": "field-c9303d02-155e-4438-a37a-38b4307e4709",
										"type": "menuitem",
										"caption": "Test 1",
										"name": "TEST1",
										"action": "ENTITYLISTER",
										"actiondata": "{\n\ttype: 'ENTITYLISTER',\n\tentity: 'ENTITY'\n}",
										"permissions": "",
										"icon": "",
										"tip": "",
										"isenabled": true,
										"container": false,
										"metadata": ""
									},
									{
										"id": "field-afe87c66-96e3-48ce-85a5-828b0f74ce84",
										"type": "separator",
										"name": "SEP1",
										"caption": "Separator",
										"container": false
									},
									{
										"id": "field-5c943671-b6dd-4c57-b8be-271538a2f8cd",
										"type": "menuitem",
										"caption": "Test 2",
										"name": "TEST2",
										"action": "ENTITYLISTER",
										"actiondata": "{\n\ttype: 'ENTITYLISTER',\n\tentity: 'ENTITY'\n}",
										"permissions": "",
										"icon": "",
										"tip": "",
										"isenabled": true,
										"container": false,
										"metadata": ""
									}
								]
							}
						]
					}
				]
			}
		},
		"usersettings": {
			"usersettings": {
				"code": "USERSETTINGS",
				"sections": [
					{
						"id": "section-bcfcded6-b4ac-4cf1-80b9-a8e0a7c78d58",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-80974be8-aec0-4ac2-bdb3-1da02bb7efc5",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-3e5ebbe1-3249-49d9-9d05-e4d710215a1e",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"required": true,
										"value": "USERSETTINGS",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-5d5c83f6-dbe1-48ff-8cc5-cabc4f7a5644",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"required": true,
										"value": "24",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									},
									{
										"id": "field-1eccfd81-2a57-4763-95d4-17e28f3d3cc5",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"required": true,
										"value": "USERSETTINGS",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7601f573-86c9-4751-b383-b7634245ec35",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"required": true,
										"value": "User Settings",
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-dd19f092-16d1-44af-8d70-b10767687572",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"classes": "",
								"visible": true,
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-59692b21-81cb-4b4c-a8ac-320f4319cbec",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-729c15e3-eff7-4d98-86e2-3a225a7a62b9",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-14f3203d-81f1-4b9e-ac59-c2fc71b4e544",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"required": true,
										"value": "6",
										"container": false,
										"classes": "",
										"visible": true,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-2ac514b9-ec47-4006-90fa-fe58cae576f6",
						"caption": "Form Data",
						"visible": true,
						"containers": [
							{
								"id": "container-d0f28d82-f8cf-4355-9f7e-253700654c45",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Form Data",
								"caption": "Form Data",
								"children": [
									{
										"id": "field-22f2145f-eaf6-45c9-b9ed-bba29d4d9264",
										"type": "textbox",
										"caption": "Code",
										"container": false,
										"name": "CODE",
										"label": "Code",
										"classes": "",
										"value": "USERSETTINGS",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": false
									},
									{
										"id": "field-dd35ebd4-e8d5-4d9a-8ca6-dc91047179b6",
										"type": "textbox",
										"caption": "User Name",
										"container": false,
										"name": "USERNAME",
										"label": "User Name",
										"classes": "",
										"value": "Fred",
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-39da58af-45a3-410d-bb8b-48bdc4ac6013",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"container": false,
										"classes": "",
										"visible": true,
										"required": false,
										"readonly": false,
										"tooltip": "",
										"metadata": ""
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			}
		},
		"menuoperation": {
			"developer--entity": {
				"code": "developer--entity",
				"sections": [
					{
						"id": "section-b0298767-34eb-41f2-b42b-a091a6c8c019",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-bc2511f2-70b4-4173-a776-d09c51053436",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-1e02120e-3ca5-44e8-8289-42ad1b1932de",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-8313f077-983f-4813-83a7-7cb228545869",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-39758445-b02d-4757-9be6-b5be71fea2d4",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-d33efd62-9385-49d7-8082-f4206e641398",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Menu Operation",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-1f3c4aaa-b4d2-4284-b623-b4d035fd2306",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-810efc56-8c2b-4590-98fe-e87055a80250",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-66c1e1e8-b05c-476f-82ab-0170304fdb1c",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-30de152b-187f-4c0e-a4e7-e310d84e1386",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-22f9e003-f870-4359-8787-9ff64c072701",
						"caption": "Menu Operation",
						"visible": true,
						"containers": [
							{
								"id": "container-a0e8d9ea-4340-48ba-94e1-49e1ba14c860",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Menu Operation",
								"caption": "Menu Operation",
								"children": [
									{
										"id": "field-0584c8fe-f68d-4bb6-9c93-c29ed930553c",
										"type": "textbox",
										"caption": "Code (the item name)",
										"label": "Code (the item name)",
										"name": "CODE",
										"value": "ENTITY",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-66220cf9-37d9-44bb-90e8-5b22264fa6c5",
										"type": "textbox",
										"caption": "Caption",
										"label": "Caption",
										"name": "CAPTION",
										"value": "Entities",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-303bb038-80f7-400d-bd5a-8f7bc583819b",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "List the entities",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-ade7c4b2-c98b-4c84-803f-f9a05c73c0a9",
										"type": "textbox",
										"caption": "Menu",
										"label": "Menu",
										"name": "MENU",
										"value": "DEVELOPER",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9fb681b7-7222-428e-9ae4-7604c7df12a6",
										"type": "textbox",
										"caption": "In (Top level = MENUITEMS)",
										"label": "In (Top level = MENUITEMS)",
										"name": "SUBMENU",
										"value": "MENUITEMS",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-dec4b833-562d-4a8a-ab22-6d346fab2767",
										"type": "number",
										"caption": "Order",
										"label": "Order",
										"name": "ORDER",
										"value": "1",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-a4a3063d-775c-44a6-9b10-5cba5be944aa",
										"type": "textbox",
										"caption": "Action",
										"label": "Action",
										"name": "ACTION",
										"value": "ENTITYLISTER",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7487da0e-5beb-4637-ba25-0def18fd9817",
										"type": "multilinetextbox",
										"caption": "Action Data (JSON)",
										"label": "Action Data (JSON)",
										"name": "ACTIONDATA",
										"value": "{\n\ttype: 'ENTITYLISTER',\n\tentity: 'ENTITY'\n}",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9e0c1069-5139-4005-b60c-e6fa183149c4",
										"type": "textbox",
										"caption": "Permissions (comma separated)",
										"label": "Permissions (comma separated)",
										"name": "PERMISSIONS",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-b8bd49c3-117c-4946-9442-6f32ba34f71e",
										"type": "textbox",
										"caption": "Icon",
										"label": "Icon",
										"name": "ICON",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-e1f2f696-4788-4a53-b8dd-5a50b8bd23bd",
										"type": "textbox",
										"caption": "Tool Tip",
										"label": "Tool Tip",
										"name": "TIP",
										"value": "List the entities",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-59e06114-00df-4a3d-ad6c-f7f10f719425",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-811012d2-ee7f-458f-be9f-71785a84adfb",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"developer--formlayout": {
				"code": "developer--formlayout",
				"sections": [
					{
						"id": "section-b0298767-34eb-41f2-b42b-a091a6c8c019",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-bc2511f2-70b4-4173-a776-d09c51053436",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-1e02120e-3ca5-44e8-8289-42ad1b1932de",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-8313f077-983f-4813-83a7-7cb228545869",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-39758445-b02d-4757-9be6-b5be71fea2d4",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-d33efd62-9385-49d7-8082-f4206e641398",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Menu Operation",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-1f3c4aaa-b4d2-4284-b623-b4d035fd2306",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-810efc56-8c2b-4590-98fe-e87055a80250",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-66c1e1e8-b05c-476f-82ab-0170304fdb1c",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-30de152b-187f-4c0e-a4e7-e310d84e1386",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-22f9e003-f870-4359-8787-9ff64c072701",
						"caption": "Menu Operation",
						"visible": true,
						"containers": [
							{
								"id": "container-a0e8d9ea-4340-48ba-94e1-49e1ba14c860",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Menu Operation",
								"caption": "Menu Operation",
								"children": [
									{
										"id": "field-0584c8fe-f68d-4bb6-9c93-c29ed930553c",
										"type": "textbox",
										"caption": "Code (the item name)",
										"label": "Code (the item name)",
										"name": "CODE",
										"value": "FORMLAYOUT",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-66220cf9-37d9-44bb-90e8-5b22264fa6c5",
										"type": "textbox",
										"caption": "Caption",
										"label": "Caption",
										"name": "CAPTION",
										"value": "Form Layouts",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-303bb038-80f7-400d-bd5a-8f7bc583819b",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "List the form layouts",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-ade7c4b2-c98b-4c84-803f-f9a05c73c0a9",
										"type": "textbox",
										"caption": "Menu",
										"label": "Menu",
										"name": "MENU",
										"value": "DEVELOPER",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9fb681b7-7222-428e-9ae4-7604c7df12a6",
										"type": "textbox",
										"caption": "In (Top level = MENUITEMS)",
										"label": "In (Top level = MENUITEMS)",
										"name": "SUBMENU",
										"value": "MENUITEMS",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-dec4b833-562d-4a8a-ab22-6d346fab2767",
										"type": "number",
										"caption": "Order",
										"label": "Order",
										"name": "ORDER",
										"value": "2",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-a4a3063d-775c-44a6-9b10-5cba5be944aa",
										"type": "textbox",
										"caption": "Action",
										"label": "Action",
										"name": "ACTION",
										"value": "LAYOUTLISTER",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7487da0e-5beb-4637-ba25-0def18fd9817",
										"type": "multilinetextbox",
										"caption": "Action Data (JSON)",
										"label": "Action Data (JSON)",
										"name": "ACTIONDATA",
										"value": "{\n\ttype: 'LAYOUTLISTER',\n\tsubtype: 'FORMLAYOUT',\n\tdesigner: 'frmFormDesigner'\n}",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9e0c1069-5139-4005-b60c-e6fa183149c4",
										"type": "textbox",
										"caption": "Permissions (comma separated)",
										"label": "Permissions (comma separated)",
										"name": "PERMISSIONS",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-b8bd49c3-117c-4946-9442-6f32ba34f71e",
										"type": "textbox",
										"caption": "Icon",
										"label": "Icon",
										"name": "ICON",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-e1f2f696-4788-4a53-b8dd-5a50b8bd23bd",
										"type": "textbox",
										"caption": "Tool Tip",
										"label": "Tool Tip",
										"name": "TIP",
										"value": "List the form layouts",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-59e06114-00df-4a3d-ad6c-f7f10f719425",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-811012d2-ee7f-458f-be9f-71785a84adfb",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"developer--menulayout": {
				"code": "developer--menulayout",
				"sections": [
					{
						"id": "section-b0298767-34eb-41f2-b42b-a091a6c8c019",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-bc2511f2-70b4-4173-a776-d09c51053436",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-1e02120e-3ca5-44e8-8289-42ad1b1932de",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-8313f077-983f-4813-83a7-7cb228545869",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-39758445-b02d-4757-9be6-b5be71fea2d4",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-d33efd62-9385-49d7-8082-f4206e641398",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Menu Operation",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-1f3c4aaa-b4d2-4284-b623-b4d035fd2306",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-810efc56-8c2b-4590-98fe-e87055a80250",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-66c1e1e8-b05c-476f-82ab-0170304fdb1c",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-30de152b-187f-4c0e-a4e7-e310d84e1386",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-22f9e003-f870-4359-8787-9ff64c072701",
						"caption": "Menu Operation",
						"visible": true,
						"containers": [
							{
								"id": "container-a0e8d9ea-4340-48ba-94e1-49e1ba14c860",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Menu Operation",
								"caption": "Menu Operation",
								"children": [
									{
										"id": "field-0584c8fe-f68d-4bb6-9c93-c29ed930553c",
										"type": "textbox",
										"caption": "Code (the item name)",
										"label": "Code (the item name)",
										"name": "CODE",
										"value": "MENULAYOUT",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-66220cf9-37d9-44bb-90e8-5b22264fa6c5",
										"type": "textbox",
										"caption": "Caption",
										"label": "Caption",
										"name": "CAPTION",
										"value": "Menus",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-303bb038-80f7-400d-bd5a-8f7bc583819b",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "List the menus",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-ade7c4b2-c98b-4c84-803f-f9a05c73c0a9",
										"type": "textbox",
										"caption": "Menu",
										"label": "Menu",
										"name": "MENU",
										"value": "DEVELOPER",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9fb681b7-7222-428e-9ae4-7604c7df12a6",
										"type": "textbox",
										"caption": "In (Top level = MENUITEMS)",
										"label": "In (Top level = MENUITEMS)",
										"name": "SUBMENU",
										"value": "MENUITEMS",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-dec4b833-562d-4a8a-ab22-6d346fab2767",
										"type": "number",
										"caption": "Order",
										"label": "Order",
										"name": "ORDER",
										"value": "3",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-a4a3063d-775c-44a6-9b10-5cba5be944aa",
										"type": "textbox",
										"caption": "Action",
										"label": "Action",
										"name": "ACTION",
										"value": "LAYOUTLISTER",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7487da0e-5beb-4637-ba25-0def18fd9817",
										"type": "multilinetextbox",
										"caption": "Action Data (JSON)",
										"label": "Action Data (JSON)",
										"name": "ACTIONDATA",
										"value": "{\n\ttype: 'LAYOUTLISTER',\n\tsubtype: 'MENULAYOUT',\n\tdesigner: 'frmMenuDesigner'\n}",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9e0c1069-5139-4005-b60c-e6fa183149c4",
										"type": "textbox",
										"caption": "Permissions (comma separated)",
										"label": "Permissions (comma separated)",
										"name": "PERMISSIONS",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-b8bd49c3-117c-4946-9442-6f32ba34f71e",
										"type": "textbox",
										"caption": "Icon",
										"label": "Icon",
										"name": "ICON",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-e1f2f696-4788-4a53-b8dd-5a50b8bd23bd",
										"type": "textbox",
										"caption": "Tool Tip",
										"label": "Tool Tip",
										"name": "TIP",
										"value": "List the menus",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-59e06114-00df-4a3d-ad6c-f7f10f719425",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-811012d2-ee7f-458f-be9f-71785a84adfb",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"developer--project": {
				"code": "developer--project",
				"sections": [
					{
						"id": "section-b0298767-34eb-41f2-b42b-a091a6c8c019",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-bc2511f2-70b4-4173-a776-d09c51053436",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-1e02120e-3ca5-44e8-8289-42ad1b1932de",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-8313f077-983f-4813-83a7-7cb228545869",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-39758445-b02d-4757-9be6-b5be71fea2d4",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-d33efd62-9385-49d7-8082-f4206e641398",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Menu Operation",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-1f3c4aaa-b4d2-4284-b623-b4d035fd2306",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-810efc56-8c2b-4590-98fe-e87055a80250",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-66c1e1e8-b05c-476f-82ab-0170304fdb1c",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-30de152b-187f-4c0e-a4e7-e310d84e1386",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-22f9e003-f870-4359-8787-9ff64c072701",
						"caption": "Menu Operation",
						"visible": true,
						"containers": [
							{
								"id": "container-a0e8d9ea-4340-48ba-94e1-49e1ba14c860",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Menu Operation",
								"caption": "Menu Operation",
								"children": [
									{
										"id": "field-0584c8fe-f68d-4bb6-9c93-c29ed930553c",
										"type": "textbox",
										"caption": "Code (the item name)",
										"label": "Code (the item name)",
										"name": "CODE",
										"value": "PROJECT",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-66220cf9-37d9-44bb-90e8-5b22264fa6c5",
										"type": "textbox",
										"caption": "Caption",
										"label": "Caption",
										"name": "CAPTION",
										"value": "Project",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-303bb038-80f7-400d-bd5a-8f7bc583819b",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Load, save and create projects",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-ade7c4b2-c98b-4c84-803f-f9a05c73c0a9",
										"type": "textbox",
										"caption": "Menu",
										"label": "Menu",
										"name": "MENU",
										"value": "DEVELOPER",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9fb681b7-7222-428e-9ae4-7604c7df12a6",
										"type": "textbox",
										"caption": "In (Top level = MENUITEMS)",
										"label": "In (Top level = MENUITEMS)",
										"name": "SUBMENU",
										"value": "MENUITEMS",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-dec4b833-562d-4a8a-ab22-6d346fab2767",
										"type": "number",
										"caption": "Order",
										"label": "Order",
										"name": "ORDER",
										"value": "4",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-a4a3063d-775c-44a6-9b10-5cba5be944aa",
										"type": "textbox",
										"caption": "Action",
										"label": "Action",
										"name": "ACTION",
										"value": "OPENFORM",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7487da0e-5beb-4637-ba25-0def18fd9817",
										"type": "multilinetextbox",
										"caption": "Action Data (JSON)",
										"label": "Action Data (JSON)",
										"name": "ACTIONDATA",
										"value": "{\n\tform: 'frmProject'\n}",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9e0c1069-5139-4005-b60c-e6fa183149c4",
										"type": "textbox",
										"caption": "Permissions (comma separated)",
										"label": "Permissions (comma separated)",
										"name": "PERMISSIONS",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-b8bd49c3-117c-4946-9442-6f32ba34f71e",
										"type": "textbox",
										"caption": "Icon",
										"label": "Icon",
										"name": "ICON",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-e1f2f696-4788-4a53-b8dd-5a50b8bd23bd",
										"type": "textbox",
										"caption": "Tool Tip",
										"label": "Tool Tip",
										"name": "TIP",
										"value": "Load, save and create projects",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-59e06114-00df-4a3d-ad6c-f7f10f719425",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-811012d2-ee7f-458f-be9f-71785a84adfb",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"developer--build": {
				"code": "developer--build",
				"sections": [
					{
						"id": "section-b0298767-34eb-41f2-b42b-a091a6c8c019",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-bc2511f2-70b4-4173-a776-d09c51053436",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-1e02120e-3ca5-44e8-8289-42ad1b1932de",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-8313f077-983f-4813-83a7-7cb228545869",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-39758445-b02d-4757-9be6-b5be71fea2d4",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-d33efd62-9385-49d7-8082-f4206e641398",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Menu Operation",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-1f3c4aaa-b4d2-4284-b623-b4d035fd2306",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-810efc56-8c2b-4590-98fe-e87055a80250",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-66c1e1e8-b05c-476f-82ab-0170304fdb1c",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-30de152b-187f-4c0e-a4e7-e310d84e1386",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-22f9e003-f870-4359-8787-9ff64c072701",
						"caption": "Menu Operation",
						"visible": true,
						"containers": [
							{
								"id": "container-a0e8d9ea-4340-48ba-94e1-49e1ba14c860",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Menu Operation",
								"caption": "Menu Operation",
								"children": [
									{
										"id": "field-0584c8fe-f68d-4bb6-9c93-c29ed930553c",
										"type": "textbox",
										"caption": "Code (the item name)",
										"label": "Code (the item name)",
										"name": "CODE",
										"value": "BUILD",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-66220cf9-37d9-44bb-90e8-5b22264fa6c5",
										"type": "textbox",
										"caption": "Caption",
										"label": "Caption",
										"name": "CAPTION",
										"value": "Build",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-303bb038-80f7-400d-bd5a-8f7bc583819b",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Build the application into a package",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-ade7c4b2-c98b-4c84-803f-f9a05c73c0a9",
										"type": "textbox",
										"caption": "Menu",
										"label": "Menu",
										"name": "MENU",
										"value": "DEVELOPER",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9fb681b7-7222-428e-9ae4-7604c7df12a6",
										"type": "textbox",
										"caption": "In (Top level = MENUITEMS)",
										"label": "In (Top level = MENUITEMS)",
										"name": "SUBMENU",
										"value": "MENUITEMS",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-dec4b833-562d-4a8a-ab22-6d346fab2767",
										"type": "number",
										"caption": "Order",
										"label": "Order",
										"name": "ORDER",
										"value": "5",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-a4a3063d-775c-44a6-9b10-5cba5be944aa",
										"type": "textbox",
										"caption": "Action",
										"label": "Action",
										"name": "ACTION",
										"value": "OPENFORM",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7487da0e-5beb-4637-ba25-0def18fd9817",
										"type": "multilinetextbox",
										"caption": "Action Data (JSON)",
										"label": "Action Data (JSON)",
										"name": "ACTIONDATA",
										"value": "{\n\tform: 'frmBuild'\n}",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9e0c1069-5139-4005-b60c-e6fa183149c4",
										"type": "textbox",
										"caption": "Permissions (comma separated)",
										"label": "Permissions (comma separated)",
										"name": "PERMISSIONS",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-b8bd49c3-117c-4946-9442-6f32ba34f71e",
										"type": "textbox",
										"caption": "Icon",
										"label": "Icon",
										"name": "ICON",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-e1f2f696-4788-4a53-b8dd-5a50b8bd23bd",
										"type": "textbox",
										"caption": "Tool Tip",
										"label": "Tool Tip",
										"name": "TIP",
										"value": "Build the application into a package",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-59e06114-00df-4a3d-ad6c-f7f10f719425",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-811012d2-ee7f-458f-be9f-71785a84adfb",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"main--usersettings": {
				"code": "main--usersettings",
				"sections": [
					{
						"id": "section-b0298767-34eb-41f2-b42b-a091a6c8c019",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-bc2511f2-70b4-4173-a776-d09c51053436",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-1e02120e-3ca5-44e8-8289-42ad1b1932de",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-8313f077-983f-4813-83a7-7cb228545869",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-39758445-b02d-4757-9be6-b5be71fea2d4",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-d33efd62-9385-49d7-8082-f4206e641398",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Menu Operation",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-1f3c4aaa-b4d2-4284-b623-b4d035fd2306",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-810efc56-8c2b-4590-98fe-e87055a80250",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-66c1e1e8-b05c-476f-82ab-0170304fdb1c",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-30de152b-187f-4c0e-a4e7-e310d84e1386",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-22f9e003-f870-4359-8787-9ff64c072701",
						"caption": "Menu Operation",
						"visible": true,
						"containers": [
							{
								"id": "container-a0e8d9ea-4340-48ba-94e1-49e1ba14c860",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Menu Operation",
								"caption": "Menu Operation",
								"children": [
									{
										"id": "field-0584c8fe-f68d-4bb6-9c93-c29ed930553c",
										"type": "textbox",
										"caption": "Code (the item name)",
										"label": "Code (the item name)",
										"name": "CODE",
										"value": "USERSETTINGS",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-66220cf9-37d9-44bb-90e8-5b22264fa6c5",
										"type": "textbox",
										"caption": "Caption",
										"label": "Caption",
										"name": "CAPTION",
										"value": "User Settings",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-303bb038-80f7-400d-bd5a-8f7bc583819b",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Edit the user settings",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-ade7c4b2-c98b-4c84-803f-f9a05c73c0a9",
										"type": "textbox",
										"caption": "Menu",
										"label": "Menu",
										"name": "MENU",
										"value": "MAIN",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9fb681b7-7222-428e-9ae4-7604c7df12a6",
										"type": "textbox",
										"caption": "In (Top level = MENUITEMS)",
										"label": "In (Top level = MENUITEMS)",
										"name": "SUBMENU",
										"value": "MENUITEMS",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-dec4b833-562d-4a8a-ab22-6d346fab2767",
										"type": "number",
										"caption": "Order",
										"label": "Order",
										"name": "ORDER",
										"value": "1",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-a4a3063d-775c-44a6-9b10-5cba5be944aa",
										"type": "textbox",
										"caption": "Action",
										"label": "Action",
										"name": "ACTION",
										"value": "OPENENTITYFORM",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7487da0e-5beb-4637-ba25-0def18fd9817",
										"type": "multilinetextbox",
										"caption": "Action Data (JSON)",
										"label": "Action Data (JSON)",
										"name": "ACTIONDATA",
										"value": "{\n    entity: 'USERSETTINGS',\n    code: 'USERSETTINGS',\n    mode: 'EDIT'\n}",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9e0c1069-5139-4005-b60c-e6fa183149c4",
										"type": "textbox",
										"caption": "Permissions (comma separated)",
										"label": "Permissions (comma separated)",
										"name": "PERMISSIONS",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-b8bd49c3-117c-4946-9442-6f32ba34f71e",
										"type": "textbox",
										"caption": "Icon",
										"label": "Icon",
										"name": "ICON",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-e1f2f696-4788-4a53-b8dd-5a50b8bd23bd",
										"type": "textbox",
										"caption": "Tool Tip",
										"label": "Tool Tip",
										"name": "TIP",
										"value": "Edit the user settings",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-59e06114-00df-4a3d-ad6c-f7f10f719425",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-811012d2-ee7f-458f-be9f-71785a84adfb",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"main--tests": {
				"code": "main--tests",
				"sections": [
					{
						"id": "section-b0298767-34eb-41f2-b42b-a091a6c8c019",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-bc2511f2-70b4-4173-a776-d09c51053436",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-1e02120e-3ca5-44e8-8289-42ad1b1932de",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-8313f077-983f-4813-83a7-7cb228545869",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-39758445-b02d-4757-9be6-b5be71fea2d4",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-d33efd62-9385-49d7-8082-f4206e641398",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Menu Operation",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-1f3c4aaa-b4d2-4284-b623-b4d035fd2306",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-810efc56-8c2b-4590-98fe-e87055a80250",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-66c1e1e8-b05c-476f-82ab-0170304fdb1c",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-30de152b-187f-4c0e-a4e7-e310d84e1386",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-22f9e003-f870-4359-8787-9ff64c072701",
						"caption": "Menu Operation",
						"visible": true,
						"containers": [
							{
								"id": "container-a0e8d9ea-4340-48ba-94e1-49e1ba14c860",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Menu Operation",
								"caption": "Menu Operation",
								"children": [
									{
										"id": "field-0584c8fe-f68d-4bb6-9c93-c29ed930553c",
										"type": "textbox",
										"caption": "Code (the item name)",
										"label": "Code (the item name)",
										"name": "CODE",
										"value": "TESTS",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-66220cf9-37d9-44bb-90e8-5b22264fa6c5",
										"type": "textbox",
										"caption": "Caption",
										"label": "Caption",
										"name": "CAPTION",
										"value": "Tests",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-303bb038-80f7-400d-bd5a-8f7bc583819b",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Test listers",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-ade7c4b2-c98b-4c84-803f-f9a05c73c0a9",
										"type": "textbox",
										"caption": "Menu",
										"label": "Menu",
										"name": "MENU",
										"value": "MAIN",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9fb681b7-7222-428e-9ae4-7604c7df12a6",
										"type": "textbox",
										"caption": "In (Top level = MENUITEMS)",
										"label": "In (Top level = MENUITEMS)",
										"name": "SUBMENU",
										"value": "MENUITEMS",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-dec4b833-562d-4a8a-ab22-6d346fab2767",
										"type": "number",
										"caption": "Order",
										"label": "Order",
										"name": "ORDER",
										"value": "2",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-a4a3063d-775c-44a6-9b10-5cba5be944aa",
										"type": "textbox",
										"caption": "Action",
										"label": "Action",
										"name": "ACTION",
										"value": "SUBMENU",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7487da0e-5beb-4637-ba25-0def18fd9817",
										"type": "multilinetextbox",
										"caption": "Action Data (JSON)",
										"label": "Action Data (JSON)",
										"name": "ACTIONDATA",
										"value": "{\n\tsubmenu: 'TESTS'\n}",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9e0c1069-5139-4005-b60c-e6fa183149c4",
										"type": "textbox",
										"caption": "Permissions (comma separated)",
										"label": "Permissions (comma separated)",
										"name": "PERMISSIONS",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-b8bd49c3-117c-4946-9442-6f32ba34f71e",
										"type": "textbox",
										"caption": "Icon",
										"label": "Icon",
										"name": "ICON",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-e1f2f696-4788-4a53-b8dd-5a50b8bd23bd",
										"type": "textbox",
										"caption": "Tool Tip",
										"label": "Tool Tip",
										"name": "TIP",
										"value": "Test listers",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-59e06114-00df-4a3d-ad6c-f7f10f719425",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-811012d2-ee7f-458f-be9f-71785a84adfb",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"main--test1": {
				"code": "main--test1",
				"sections": [
					{
						"id": "section-b0298767-34eb-41f2-b42b-a091a6c8c019",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-bc2511f2-70b4-4173-a776-d09c51053436",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-1e02120e-3ca5-44e8-8289-42ad1b1932de",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-8313f077-983f-4813-83a7-7cb228545869",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-39758445-b02d-4757-9be6-b5be71fea2d4",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-d33efd62-9385-49d7-8082-f4206e641398",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Menu Operation",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-1f3c4aaa-b4d2-4284-b623-b4d035fd2306",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-810efc56-8c2b-4590-98fe-e87055a80250",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-66c1e1e8-b05c-476f-82ab-0170304fdb1c",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-30de152b-187f-4c0e-a4e7-e310d84e1386",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-22f9e003-f870-4359-8787-9ff64c072701",
						"caption": "Menu Operation",
						"visible": true,
						"containers": [
							{
								"id": "container-a0e8d9ea-4340-48ba-94e1-49e1ba14c860",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Menu Operation",
								"caption": "Menu Operation",
								"children": [
									{
										"id": "field-0584c8fe-f68d-4bb6-9c93-c29ed930553c",
										"type": "textbox",
										"caption": "Code (the item name)",
										"label": "Code (the item name)",
										"name": "CODE",
										"value": "TEST1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-66220cf9-37d9-44bb-90e8-5b22264fa6c5",
										"type": "textbox",
										"caption": "Caption",
										"label": "Caption",
										"name": "CAPTION",
										"value": "Test 1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-303bb038-80f7-400d-bd5a-8f7bc583819b",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Test 1",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-ade7c4b2-c98b-4c84-803f-f9a05c73c0a9",
										"type": "textbox",
										"caption": "Menu",
										"label": "Menu",
										"name": "MENU",
										"value": "MAIN",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9fb681b7-7222-428e-9ae4-7604c7df12a6",
										"type": "textbox",
										"caption": "In (Top level = MENUITEMS)",
										"label": "In (Top level = MENUITEMS)",
										"name": "SUBMENU",
										"value": "TESTS",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-dec4b833-562d-4a8a-ab22-6d346fab2767",
										"type": "number",
										"caption": "Order",
										"label": "Order",
										"name": "ORDER",
										"value": "3",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-a4a3063d-775c-44a6-9b10-5cba5be944aa",
										"type": "textbox",
										"caption": "Action",
										"label": "Action",
										"name": "ACTION",
										"value": "ENTITYLISTER",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7487da0e-5beb-4637-ba25-0def18fd9817",
										"type": "multilinetextbox",
										"caption": "Action Data (JSON)",
										"label": "Action Data (JSON)",
										"name": "ACTIONDATA",
										"value": "{\n\ttype: 'ENTITYLISTER',\n\tentity: 'ENTITY'\n}",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9e0c1069-5139-4005-b60c-e6fa183149c4",
										"type": "textbox",
										"caption": "Permissions (comma separated)",
										"label": "Permissions (comma separated)",
										"name": "PERMISSIONS",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-b8bd49c3-117c-4946-9442-6f32ba34f71e",
										"type": "textbox",
										"caption": "Icon",
										"label": "Icon",
										"name": "ICON",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-e1f2f696-4788-4a53-b8dd-5a50b8bd23bd",
										"type": "textbox",
										"caption": "Tool Tip",
										"label": "Tool Tip",
										"name": "TIP",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-59e06114-00df-4a3d-ad6c-f7f10f719425",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-811012d2-ee7f-458f-be9f-71785a84adfb",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			},
			"main--test2": {
				"code": "main--test2",
				"sections": [
					{
						"id": "section-b0298767-34eb-41f2-b42b-a091a6c8c019",
						"caption": "Form Header",
						"visible": false,
						"containers": [
							{
								"id": "container-bc2511f2-70b4-4173-a776-d09c51053436",
								"type": "verticalcontainer",
								"name": "FORMHEADER",
								"label": "Form Header",
								"caption": "Form Header",
								"children": [
									{
										"id": "field-1e02120e-3ca5-44e8-8289-42ad1b1932de",
										"type": "textbox",
										"caption": "Entity Name",
										"label": "Entity Name",
										"name": "ENTITYNAME",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-8313f077-983f-4813-83a7-7cb228545869",
										"type": "number",
										"caption": "Form Version",
										"label": "Form Version",
										"name": "FORMVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-39758445-b02d-4757-9be6-b5be71fea2d4",
										"type": "textbox",
										"caption": "Code",
										"label": "Code",
										"name": "CODE",
										"value": "MENUOPERATION",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-d33efd62-9385-49d7-8082-f4206e641398",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Menu Operation",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-1f3c4aaa-b4d2-4284-b623-b4d035fd2306",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-810efc56-8c2b-4590-98fe-e87055a80250",
						"caption": "Data Header",
						"visible": false,
						"containers": [
							{
								"id": "container-66c1e1e8-b05c-476f-82ab-0170304fdb1c",
								"type": "verticalcontainer",
								"name": "DATAHEADER",
								"label": "Data Header",
								"caption": "Data Header",
								"children": [
									{
										"id": "field-30de152b-187f-4c0e-a4e7-e310d84e1386",
										"type": "number",
										"caption": "Data Version",
										"label": "Data Version",
										"name": "DATAVERSION",
										"value": "1",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					},
					{
						"id": "section-22f9e003-f870-4359-8787-9ff64c072701",
						"caption": "Menu Operation",
						"visible": true,
						"containers": [
							{
								"id": "container-a0e8d9ea-4340-48ba-94e1-49e1ba14c860",
								"type": "verticalcontainer",
								"name": "FORMDATA",
								"label": "Menu Operation",
								"caption": "Menu Operation",
								"children": [
									{
										"id": "field-0584c8fe-f68d-4bb6-9c93-c29ed930553c",
										"type": "textbox",
										"caption": "Code (the item name)",
										"label": "Code (the item name)",
										"name": "CODE",
										"value": "TEST2",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-66220cf9-37d9-44bb-90e8-5b22264fa6c5",
										"type": "textbox",
										"caption": "Caption",
										"label": "Caption",
										"name": "CAPTION",
										"value": "Test 2",
										"required": true,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-303bb038-80f7-400d-bd5a-8f7bc583819b",
										"type": "textbox",
										"caption": "Description",
										"label": "Description",
										"name": "DESCRIPTION",
										"value": "Test 2",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-ade7c4b2-c98b-4c84-803f-f9a05c73c0a9",
										"type": "textbox",
										"caption": "Menu",
										"label": "Menu",
										"name": "MENU",
										"value": "MAIN",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9fb681b7-7222-428e-9ae4-7604c7df12a6",
										"type": "textbox",
										"caption": "In (Top level = MENUITEMS)",
										"label": "In (Top level = MENUITEMS)",
										"name": "SUBMENU",
										"value": "TESTS",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": true,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-dec4b833-562d-4a8a-ab22-6d346fab2767",
										"type": "number",
										"caption": "Order",
										"label": "Order",
										"name": "ORDER",
										"value": "4",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-a4a3063d-775c-44a6-9b10-5cba5be944aa",
										"type": "textbox",
										"caption": "Action",
										"label": "Action",
										"name": "ACTION",
										"value": "ENTITYLISTER",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-7487da0e-5beb-4637-ba25-0def18fd9817",
										"type": "multilinetextbox",
										"caption": "Action Data (JSON)",
										"label": "Action Data (JSON)",
										"name": "ACTIONDATA",
										"value": "{\n\ttype: 'ENTITYLISTER',\n\tentity: 'ENTITY'\n}",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-9e0c1069-5139-4005-b60c-e6fa183149c4",
										"type": "textbox",
										"caption": "Permissions (comma separated)",
										"label": "Permissions (comma separated)",
										"name": "PERMISSIONS",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-b8bd49c3-117c-4946-9442-6f32ba34f71e",
										"type": "textbox",
										"caption": "Icon",
										"label": "Icon",
										"name": "ICON",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-e1f2f696-4788-4a53-b8dd-5a50b8bd23bd",
										"type": "textbox",
										"caption": "Tool Tip",
										"label": "Tool Tip",
										"name": "TIP",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-59e06114-00df-4a3d-ad6c-f7f10f719425",
										"type": "checkbox",
										"caption": "Is Enabled?",
										"label": "Is Enabled?",
										"name": "ISENABLED",
										"value": true,
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									},
									{
										"id": "field-811012d2-ee7f-458f-be9f-71785a84adfb",
										"type": "multilinetextbox",
										"caption": "Notes",
										"label": "Notes",
										"name": "NOTES",
										"value": "",
										"required": false,
										"container": false,
										"classes": "",
										"readonly": false,
										"tooltip": "",
										"metadata": "",
										"visible": true
									}
								],
								"visible": true,
								"classes": "",
								"tooltip": "",
								"metadata": ""
							}
						]
					}
				]
			}
		}
	}
};
