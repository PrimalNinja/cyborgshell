#!/usr/bin/env python3
# tools/make-sample-todo.py - builds project/todo.cdp.json, the Todo demonstration application, from the builder
# layer of project/builder.cdp.json plus a Todo application layer; also regenerates js/sampleProjects.js.
# Run from the applicationbuilder folder. (c) 2026 Cyborg Unicorn Pty Ltd.
import json, uuid, copy, datetime

base = json.load(open('project/builder.cdp.json'))

# ---- the default form js/frmEntity.js: what an entity's own js (formlayout/<entity>.js, beside its layout) starts from
default_form = open('js/frmEntity.js').read().replace('\r\n', '\n')
base.get('types', {}).pop('code', None)
json.dump(base, open('project/builder.cdp.json', 'w'), indent='\t')

def g(p): return p + str(uuid.uuid4())

def field(type_, name, caption, value='', **extra):
    f = {"id": g('field-'), "type": type_, "caption": caption, "container": False, "name": name, "label": caption,
         "classes": "", "value": value, "required": False, "readonly": False, "tooltip": "", "metadata": "", "visible": True}
    f.update(extra)
    return f

def header(entity, formversion, code, description):
    return {"id": g('section-'), "caption": "Form Header", "visible": False, "containers": [
        {"id": g('container-'), "type": "verticalcontainer", "name": "FORMHEADER", "label": "Form Header", "caption": "Form Header", "children": [
            field('textbox', 'ENTITYNAME', 'Entity Name', entity), field('number', 'FORMVERSION', 'Form Version', str(formversion)),
            field('textbox', 'CODE', 'Code', code), field('textbox', 'DESCRIPTION', 'Description', description), field('checkbox', 'ISENABLED', 'Is Enabled?', True)]}]}

def dataheader(dataversion):
    return {"id": g('section-'), "caption": "Data Header", "visible": False, "containers": [
        {"id": g('container-'), "type": "verticalcontainer", "name": "DATAHEADER", "label": "Data Header", "caption": "Data Header", "children": [
            field('number', 'DATAVERSION', 'Data Version', str(dataversion))]}]}

def layout(entity, description, fields, section_caption='Form Data'):
    return {"code": entity.upper(), "sections": [header(entity.upper(), 1, entity.upper(), description), dataheader(1),
        {"id": g('section-'), "caption": section_caption, "visible": True, "containers": [
            {"id": g('container-'), "type": "verticalcontainer", "name": "FORMDATA", "label": section_caption, "caption": section_caption, "children": fields}]}]}

def record(layout_doc, code, values):
    doc = copy.deepcopy(layout_doc)
    doc['code'] = code.upper()
    for s in doc['sections']:
        for c in s['containers']:
            for ch in c['children']:
                if c['name'] == 'FORMDATA' and ch['name'] in values:
                    ch['value'] = values[ch['name']]
                if c['name'] == 'FORMHEADER' and ch['name'] == 'CODE':
                    ch['value'] = code.upper()
    return doc

# ---- the builder layer: everything but the sample application (USERSETTINGS, MAIN)
proj = {"version": 1, "name": "todo", "description": "Todo - the demonstration application: todos with priorities and statuses (lookup entities), a lister, a menu with a submenu, seed data and code-behind", "saved": "", "types": {}}
for t, docs in base['types'].items():
    proj['types'][t] = {}
    for code, doc in docs.items():
        if code not in ('usersettings', 'main') and t not in ('usersettings',) and not (t == 'menuoperation' and code.startswith('main--')):
            proj['types'][t][code] = copy.deepcopy(doc)

# ---- entity records (the ENTITY layout: CODE, DESCRIPTION, ISENABLED, NOTES in FORMDATA)
entity_layout = proj['types']['formlayout']['entity']
def entity_record(code, description, notes):
    doc = record(entity_layout, code, {'CODE': code.upper(), 'DESCRIPTION': description, 'ISENABLED': True, 'NOTES': notes})
    return doc
proj['types']['entity']['todo'] = entity_record('TODO', 'Todo', 'A thing to do, with a priority, a status and a due date')
proj['types']['entity']['priority'] = entity_record('PRIORITY', 'Priority', 'Lookup: how urgent a todo is')
proj['types']['entity']['status'] = entity_record('STATUS', 'Status', 'Lookup: where a todo is up to')

# ---- lookup layouts (code / description entities) and their rows
lookup_fields = lambda: [field('textbox', 'CODE', 'Code', required=True), field('textbox', 'DESCRIPTION', 'Description', required=True),
                         field('number', 'DISPLAYORDER', 'Display Order', '10'), field('checkbox', 'ISENABLED', 'Is Enabled?', True), field('multilinetextbox', 'NOTES', 'Notes')]
proj['types']['formlayout']['priority'] = layout('priority', 'Priority', lookup_fields(), 'Priority')
proj['types']['formlayout']['status'] = layout('status', 'Status', lookup_fields(), 'Status')
proj['types']['priority'] = {}
for i, (c, d) in enumerate([('LOW', 'Low'), ('MEDIUM', 'Medium'), ('HIGH', 'High'), ('URGENT', 'Urgent')]):
    proj['types']['priority'][c.lower()] = record(proj['types']['formlayout']['priority'], c, {'CODE': c, 'DESCRIPTION': d, 'DISPLAYORDER': str((i + 1) * 10), 'ISENABLED': True, 'NOTES': ''})
proj['types']['status'] = {}
for i, (c, d) in enumerate([('OPEN', 'Open'), ('INPROGRESS', 'In progress'), ('BLOCKED', 'Blocked'), ('DONE', 'Done')]):
    proj['types']['status'][c.lower()] = record(proj['types']['formlayout']['status'], c, {'CODE': c, 'DESCRIPTION': d, 'DISPLAYORDER': str((i + 1) * 10), 'ISENABLED': True, 'NOTES': ''})

# ---- the TODO layout (list fields carry static options for now; entity-backed datasources are the next builder step)
prio_options = [{"code": c, "description": d} for c, d in [('LOW', 'Low'), ('MEDIUM', 'Medium'), ('HIGH', 'High'), ('URGENT', 'Urgent')]]
status_options = [{"code": c, "description": d} for c, d in [('OPEN', 'Open'), ('INPROGRESS', 'In progress'), ('BLOCKED', 'Blocked'), ('DONE', 'Done')]]
todo_fields = [
    field('textbox', 'CODE', 'Code', required=True, tooltip='A short unique code, e.g. T001'),
    field('textbox', 'TITLE', 'Title', required=True),
    field('multilinetextbox', 'DESCRIPTION', 'Description'),
    field('date', 'DUEDATE', 'Due Date'),
    field('list', 'PRIORITY', 'Priority', 'MEDIUM', options=prio_options, datasource='PRIORITY'),
    field('list', 'STATUS', 'Status', 'OPEN', options=status_options, datasource='STATUS'),
    field('checkbox', 'DONE', 'Done?', False),
    field('multilinetextbox', 'NOTES', 'Notes')]
proj['types']['formlayout']['todo'] = layout('todo', 'Todo', todo_fields, 'Todo')

# ---- listers
def lister(code, title, cols):
    return {"code": code.upper(), "title": title, "rowid": "FORMDATA.CODE",
            "fields": [{"code": "FORMDATA." + c, "caption": cap, "type": typ, "visible": True, "sortable": True} for c, cap, typ in cols]}
proj['types']['entitylister']['todo'] = lister('todo', 'Todos', [('CODE', 'Code', 'STRING'), ('TITLE', 'Title', 'STRING'), ('DUEDATE', 'Due', 'STRING'), ('PRIORITY', 'Priority', 'STRING'), ('STATUS', 'Status', 'STRING'), ('DONE', 'Done', 'BOOLEAN')])
proj['types']['entitylister']['priority'] = lister('priority', 'Priorities', [('CODE', 'Code', 'STRING'), ('DESCRIPTION', 'Description', 'STRING'), ('DISPLAYORDER', 'Order', 'STRING'), ('ISENABLED', 'Enabled', 'BOOLEAN')])
proj['types']['entitylister']['status'] = lister('status', 'Statuses', [('CODE', 'Code', 'STRING'), ('DESCRIPTION', 'Description', 'STRING'), ('DISPLAYORDER', 'Order', 'STRING'), ('ISENABLED', 'Enabled', 'BOOLEAN')])

# ---- seed todos
today = datetime.date(2026, 11, 9)
todos = [('T001', 'Write the Todo demo', 'Show entities, lookups, a lister, a menu and code-behind in one small application', 0, 'HIGH', 'INPROGRESS', False),
         ('T002', 'Build it into non-production', 'Build on the DEVELOPER bar, then look at it on the Packages tile', 1, 'MEDIUM', 'OPEN', False),
         ('T003', 'Deploy it to production', 'Everyone gets a tile for it in the launcher', 3, 'MEDIUM', 'OPEN', False),
         ('T004', 'Tick a todo off', 'Ticking Done sets the status to Done, and setting the status to Done ticks it - that is the code-behind', 2, 'LOW', 'OPEN', False),
         ('T005', 'Read the code-behind', 'Form Layouts > TODO > Code shows todo.js', -1, 'LOW', 'DONE', True)]
proj['types']['todo'] = {}
for code, title, desc, days, prio, status, done in todos:
    proj['types']['todo'][code.lower()] = record(proj['types']['formlayout']['todo'], code, {
        'CODE': code, 'TITLE': title, 'DESCRIPTION': desc, 'DUEDATE': (today + datetime.timedelta(days=days)).isoformat(),
        'PRIORITY': prio, 'STATUS': status, 'DONE': done, 'NOTES': ''})

# ---- the TODO form: formlayout/todo.js beside the TODO layout - js/frmEntity.js as frmEntity_TODO with Todo's own
# handlers (Done <-> Status) and its own check
todo_handlers = "\n".join([
    "\t// ---- Todo's own: ticking Done sets the status to DONE; choosing the status DONE ticks Done, any other unticks it",
    "",
    "\tthis.DONE_onChange = function(objThis_a, objElement_a, objEvent_a)",
    "\t{",
    "\t\tif (os.element(objThis_a).is(':checked'))",
    "\t\t{",
    "\t\t\tsetValue('STATUS', 'DONE');",
    "\t\t}",
    "\t\telse if (getValue('STATUS') === 'DONE')",
    "\t\t{",
    "\t\t\tsetValue('STATUS', 'OPEN');",
    "\t\t}",
    "\t};",
    "",
    "\tthis.STATUS_onChange = function(objThis_a, objElement_a, objEvent_a)",
    "\t{",
    "\t\tsetValue('DONE', (os.element(objThis_a).val() === 'DONE'));",
    "\t};",
    "",
    "\t// ---- the window's events"])
todo_validate = "\n".join([
    "\t// a todo needs a title",
    "\tfunction validate(arrSections_a)",
    "\t{",
    "\t\tvar blnResult = true;",
    "",
    "\t\tif (String(getValue('TITLE') || '').replace(/\\s/g, '').length === 0)",
    "\t\t{",
    "\t\t\tos.dialogAlert('A todo needs a title.');",
    "\t\t\tblnResult = false;",
    "\t\t}",
    "",
    "\t\treturn blnResult;",
    "\t}"])
todo_header = "\n".join([
    "// frmEntity_TODO - the form behind the TODO entity (formlayout/todo.js, beside its layout): the whole form, started",
    "// from the default form js/frmEntity.js, plus Todo's own: ticking Done sets the status to DONE and back, and a todo",
    "// needs a title. Everything the form does is here - load, render, save, close - change any of it.",
    "// (c) 2026 Cyborg Unicorn Pty Ltd.",
    "function frmEntity_TODO(strFormID_a, objOS_a, objParameters_a)"])
sig = "function frmEntity(strFormID_a, objOS_a, objParameters_a)"
todo_source = todo_header + default_form[default_form.index(sig) + len(sig):]
assert "\t// ---- the window's events" in todo_source
todo_source = todo_source.replace("\t// ---- the window's events", todo_handlers, 1)
std_validate_start = todo_source.index("\t// the record's own checks before it is saved")
std_validate_end = todo_source.index("\t}\n", todo_source.index("\tfunction validate(arrSections_a)")) + 3
todo_source = todo_source[:std_validate_start] + todo_validate + "\n" + todo_source[std_validate_end:]
proj['types'].pop('code', None)
proj['types']['formlayout']['todo.js'] = todo_source

# ---- MAIN menu: Todos, and a Lookups submenu
def item(name, caption, action, actiondata, tip=''):
    return {"id": g('field-'), "type": "menuitem", "caption": caption, "name": name, "action": action, "actiondata": actiondata,
            "permissions": "", "icon": "", "tip": tip, "isenabled": True, "container": False, "metadata": ""}
main = copy.deepcopy(base['types']['menulayout']['main'])
for s in main['sections']:
    for c in s['containers']:
        if c['name'] == 'MENUHEADER':
            for ch in c['children']:
                if ch['name'] == 'DESCRIPTION': ch['value'] = 'Todo'
    if s['visible'] is not False:
        s['containers'] = [
            {"id": g('container-'), "type": "verticalcontainer", "name": "MENUITEMS", "label": "Top level", "caption": "Top level", "locked": True, "children": [
                item('TODOS', 'Todos', 'ENTITYLISTER', "{\n\ttype: 'ENTITYLISTER',\n\tentity: 'TODO'\n}", 'The list of todos'),
                item('NEWTODO', 'New Todo', 'OPENENTITYFORM', "{\n\tentity: 'TODO',\n\tcode: '',\n\tmode: 'add'\n}", 'Add a todo'),
                item('LOOKUPS', 'Lookups', 'SUBMENU', "{\n\tsubmenu: 'LOOKUPS'\n}", 'Priorities and statuses')]},
            {"id": g('container-'), "type": "verticalcontainer", "name": "LOOKUPS", "label": "Lookups", "caption": "Lookups", "children": [
                item('PRIORITIES', 'Priorities', 'ENTITYLISTER', "{\n\ttype: 'ENTITYLISTER',\n\tentity: 'PRIORITY'\n}"),
                item('STATUSES', 'Statuses', 'ENTITYLISTER', "{\n\ttype: 'ENTITYLISTER',\n\tentity: 'STATUS'\n}")]}]
proj['types']['menulayout']['main'] = main

# ---- the MAIN menu's items as MENUOPERATION records (what frmMenuDesigner writes on save: menuoperation/<MENU>--<ITEM>)
def setv(sections, container, name, value):
    for s in sections:
        for c in s['containers']:
            if c['name'] == container:
                for ch in c['children']:
                    if ch['name'] == name: ch['value'] = value
menuop_layout = proj['types']['formlayout']['menuoperation']
order = 0
for s in main['sections']:
    for c in s.get('containers', []):
        if c.get('name') == 'MENUHEADER': continue
        for ch in c.get('children', []):
            if ch.get('type') == 'menuitem' and ch.get('name'):
                order += 1
                sec = copy.deepcopy(menuop_layout['sections'])
                for k, v in [('CODE', ch['name'].upper()), ('CAPTION', ch.get('caption') or ch['name']), ('DESCRIPTION', ch.get('tip') or ch.get('caption') or ch['name']), ('MENU', 'MAIN'), ('SUBMENU', c['name']), ('ORDER', str(order)), ('ACTION', ch.get('action') or ''), ('ACTIONDATA', ch.get('actiondata') or ''), ('PERMISSIONS', ch.get('permissions') or ''), ('ICON', ch.get('icon') or ''), ('TIP', ch.get('tip') or ''), ('ISENABLED', True)]:
                    setv(sec, 'FORMDATA', k, v)
                proj['types']['menuoperation'][('main--' + ch['name']).lower()] = {"code": ('main--' + ch['name']).lower(), "sections": sec}

json.dump(proj, open('project/todo.cdp.json', 'w'), indent='\t')

# js/sampleProjects.js: the samples the Project form offers
samples = {"todo": proj}
open('js/sampleProjects.js', 'w').write("// js/sampleProjects.js\n// Sample projects the Project form can load. Generated by tools/make-sample-todo.py from project/*.cdp.json.\n// (c) 2026 Cyborg Unicorn Pty Ltd.\n\nvar g_objSampleProjects = " + json.dumps(samples, indent='\t') + ";\n")
print({t: len(v) for t, v in proj['types'].items()})
