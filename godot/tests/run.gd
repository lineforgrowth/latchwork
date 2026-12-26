extends SceneTree
## Plays every clip of every object in Godot. Run with: npm run test:godot

const STEP := 1.0 / 60.0


func _initialize() -> void:
	_run.call_deferred()


func _run() -> void:
	var catalog: JSON = load("res://library/catalog.json")
	var problems: Array[String] = []
	var clips := 0
	# Arguments after -- pick a share of the objects: which share, and how many there are.
	var share := OS.get_cmdline_user_args()
	var part := int(share[0]) if share.size() == 2 else 0
	var parts := int(share[1]) if share.size() == 2 else 1
	var objects: Array = range(part, catalog.data.objects.size(), parts).map(func(i): return catalog.data.objects[i])
	for o in objects:
		var node := LatchworkObject.new()
		node.object_id = o.id
		node.play_sounds = false
		root.add_child(node)
		if node.state != o.start:
			problems.append("%s starts on '%s'" % [o.id, node.state])
		for c in o.clips:
			node.set_state(c.from)
			var seen := []
			var on_event := func(e): seen.append(e.id)
			node.event_fired.connect(on_event)
			var start := _snapshot(node)
			if not c.loop and not node.play(c.id):
				if node.clip.is_empty():
					problems.append("%s.%s did not start" % [o.id, c.id])
			var frames := 0
			while frames < 2000:
				node._process(STEP)
				frames += 1
				if c.loop and frames * STEP > c.duration:
					break
				if not c.loop and node.state == c.to and (node.clip.is_empty() or node.clip.id != c.id) and node._next.is_empty():
					break
			var ended := _snapshot(node)
			node.event_fired.disconnect(on_event)
			for e in c.events:
				if not seen.has(e.id):
					problems.append("%s.%s missed event %s" % [o.id, c.id, e.id])
			if not c.loop:
				node.set_state(c.to)
				if not _close(ended, _snapshot(node), 0.02 if o.clips.any(func(x): return x.loop) else 0.0005):
					problems.append("%s.%s does not land on %s" % [o.id, c.id, c.to])
				if c.from == c.to and not _close(start, ended, 0.0005):
					problems.append("%s.%s does not return" % [o.id, c.id])
			clips += 1
		if o.colliders.size() != node.find_children("*", "CollisionShape3D", true, false).size():
			problems.append("%s has missing colliders" % o.id)
		node.free()
	for p in problems:
		print("FAIL ", p)
	print("Godot played %d clips from %d objects with %d problems" % [clips, objects.size(), problems.size()])
	quit(1 if problems.size() else 0)


func _snapshot(node: Node) -> Dictionary:
	var out := {}
	for m in node.find_children("*", "Node3D", true, false):
		out[str(node.get_path_to(m))] = m.transform
	return out


func _close(a: Dictionary, b: Dictionary, limit: float) -> bool:
	for k in a:
		if not b.has(k) or a[k].origin.distance_to(b[k].origin) > limit:
			return false
		for i in 3:
			if a[k].basis[i].distance_to(b[k].basis[i]) > limit * 20.0:
				return false
	return true
