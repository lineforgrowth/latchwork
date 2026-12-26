## Places one Latchwork object in a scene and keeps track of its state.
##
## Set [member object_id], then call [method play] or [method interact].
class_name LatchworkObject
extends Node3D

## Sent when a clip lands on a new state.
signal state_changed(state: String)
## Sent at each marker. The dictionary holds id, label, time, sound, gain and clip.
signal event_fired(event: Dictionary)
## Sent when a clip that does not loop has finished.
signal clip_finished(clip: String)

@export var object_id := "chest"
@export_dir var library := "res://library"
@export var play_sounds := true
@export var build_colliders := true

var state := ""
var clip := {}
var entry := {}

var _player: AnimationPlayer
var _time := 0.0
var _next := ""
static var _catalogs := {}


func _ready() -> void:
	entry = _find_entry()
	if entry.is_empty():
		push_error("Latchwork has no object named '%s' in %s" % [object_id, library])
		return
	var packed: PackedScene = load(library.path_join(entry.file))
	var model := packed.instantiate()
	add_child(model)
	_player = model.find_child("AnimationPlayer", true, false)
	_player.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
	if build_colliders:
		_add_colliders(model)
	set_state(entry.start)


## Clips that can start from the current state.
func available() -> Array:
	return entry.clips.filter(func(c): return c.from == state)


## Starts a clip. Returns false when the object is busy or in the wrong state.
func play(id: String) -> bool:
	var found := _find_clip(id)
	if found.is_empty() or found.from != state:
		return false
	if not clip.is_empty():
		if not clip.loop or clip.id == id:
			return false
		_next = id
		return true
	_begin(found)
	return true


## Plays the first clip that is available from the current state.
func interact() -> bool:
	for c in available():
		if not c.loop:
			return play(c.id)
	return false


## Jumps to a named state without playing anything.
func set_state(name: String) -> void:
	for c in entry.clips:
		if c.to == name or c.from == name:
			_pose(c, c.duration if c.to == name else 0.0)
			break
	clip = {}
	_next = ""
	_enter(name)


func _process(delta: float) -> void:
	if clip.is_empty():
		return
	var before := _time
	_time = minf(_time + delta, clip.duration)
	_pose(clip, _time)
	for e in clip.events:
		if e.time >= before and e.time < _time:
			_fire(e)
	if _time < clip.duration - 0.00001:
		return
	var done := clip
	if done.loop and _next.is_empty():
		_time = 0.0
		return
	clip = {}
	if _next.is_empty():
		_enter(done.to)
		clip_finished.emit(done.id)
	else:
		var id := _next
		_next = ""
		_begin(_find_clip(id))


func _begin(c: Dictionary) -> void:
	clip = c
	_time = 0.0
	_pose(c, 0.0)


func _enter(name: String) -> void:
	if state != name:
		state = name
		state_changed.emit(name)
	for c in entry.clips:
		if c.loop and c.from == name:
			_begin(c)


func _pose(c: Dictionary, time: float) -> void:
	if _player.current_animation != c.id:
		_player.play(c.id)
	_player.seek(minf(time, _player.current_animation_length), true)


func _fire(e: Dictionary) -> void:
	event_fired.emit(e.merged({"clip": clip.id}))
	if not play_sounds or e.sound == null:
		return
	var voice := AudioStreamPlayer3D.new()
	voice.stream = load(library.path_join("sounds/%s.wav" % e.sound))
	voice.volume_db = linear_to_db(e.gain)
	voice.pitch_scale = randf_range(0.96, 1.04)
	voice.finished.connect(voice.queue_free)
	add_child(voice)
	voice.play()


func _add_colliders(model: Node) -> void:
	for c in entry.colliders:
		var part: Node3D = model.find_child(c.part, true, false)
		var body: AnimatableBody3D = part.get_node_or_null("Collider")
		if body == null:
			body = AnimatableBody3D.new()
			body.name = "Collider"
			body.sync_to_physics = false
			part.add_child(body)
		var shape := CollisionShape3D.new()
		var box := BoxShape3D.new()
		box.size = Vector3(c.size[0], c.size[1], c.size[2])
		shape.shape = box
		shape.position = Vector3(c.center[0], c.center[1], c.center[2])
		body.add_child(shape)


func _find_clip(id: String) -> Dictionary:
	for c in entry.clips:
		if c.id == id:
			return c
	return {}


func _find_entry() -> Dictionary:
	if not _catalogs.has(library):
		var file: JSON = load(library.path_join("catalog.json"))
		_catalogs[library] = file.data if file else {"objects": []}
	for o in _catalogs[library].objects:
		if o.id == object_id:
			return o
	return {}
