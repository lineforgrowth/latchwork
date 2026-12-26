# Latchwork in Godot 4

1. Copy `addons/latchwork` from this folder into your project's `addons` folder.
2. Copy the repository's `library` folder into your project as `res://library`.
3. Add a **LatchworkObject** node and set **Object Id**, for example `vault`.

```gdscript
@onready var vault: LatchworkObject = $Vault

func _ready() -> void:
	vault.state_changed.connect(func(state): print(state))
	vault.event_fired.connect(_on_vault_event)

func _on_player_used_vault() -> void:
	vault.interact() # or vault.play("unlock")

func _on_vault_event(event: Dictionary) -> void:
	if event.id == "way_is_clear":
		$Trigger.monitoring = true
```

`play()` returns `false` when the object is busy or the clip does not start from the current state. The node plays the sounds and adds box colliders to the moving parts. You can turn off **Play Sounds** and **Build Colliders** in the inspector.

## Run the demo

From the repository root, copy the library in, then open this folder in Godot:

```sh
node tools/godot.mjs --copy
```

Left and right change the object, Space uses it, and the number keys pick a clip. The addon is tested in Godot 4.7.
