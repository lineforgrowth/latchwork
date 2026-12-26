extends Node3D
## Left and right change the object. Space uses it. Number keys pick a clip.

var ids: Array = []
var index := 0
var object: LatchworkObject

@onready var label: Label = $Label
@onready var camera: Camera3D = $Camera3D


func _ready() -> void:
	var catalog: JSON = load("res://library/catalog.json")
	ids = catalog.data.objects.map(func(o): return o.id)
	_show(0)


func _show(step: int) -> void:
	if object:
		object.queue_free()
	index = wrapi(index + step, 0, ids.size())
	object = LatchworkObject.new()
	object.object_id = ids[index]
	add_child(object)
	object.state_changed.connect(func(_s): _write())
	object.clip_finished.connect(func(_c): _write())
	var low := Vector3(object.entry.bounds[0][0], object.entry.bounds[0][1], object.entry.bounds[0][2])
	var high := Vector3(object.entry.bounds[1][0], object.entry.bounds[1][1], object.entry.bounds[1][2])
	var middle := (low + high) / 2.0
	camera.position = middle + Vector3(0.5, 0.35, 1.0).normalized() * (high - low).length() * 1.35
	camera.near = (high - low).length() * 0.05
	camera.look_at(middle)
	_write()


func _write() -> void:
	var lines := ["%s: %s" % [object.entry.name, object.state], ""]
	var clips := object.available().filter(func(c): return not c.loop)
	for i in clips.size():
		lines.append("%d  %s" % [i + 1, clips[i].label])
	lines.append_array(["", "Left and right change the object"])
	label.text = "\n".join(lines)


func _unhandled_key_input(e: InputEvent) -> void:
	if not e.is_pressed() or e.is_echo():
		return
	if e.is_action("ui_left"):
		_show(-1)
	elif e.is_action("ui_right"):
		_show(1)
	elif e.keycode == KEY_SPACE:
		object.interact()
	elif e.keycode >= KEY_1 and e.keycode <= KEY_9:
		var clips := object.available().filter(func(c): return not c.loop)
		if e.keycode - KEY_1 < clips.size():
			object.play(clips[e.keycode - KEY_1].id)
