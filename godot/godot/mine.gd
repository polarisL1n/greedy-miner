extends Node2D
## 场景原点为屏幕左上角。每个岩格 24 像素，岩壁顶部比地面高 6 像素。
@export var atlas: Texture2D
@onready var lamp: ColorRect = $Lighting/Lamplight
const CELL := 24
const COLS := 31
const ROWS := 69
const GOLD := Color("#ffe685")
const MINT := Color("#94ffe1")
var bridge: JavaScriptObject
var scene: Dictionary = {}
var terrain: Array = []
var variants: Array = []
var carts: Array = []
var effects: Array = []
var clock := 0.0
var extent := Vector2(480,264)
var camera := Vector2.ZERO
var hero := Vector2.ZERO
var light: ShaderMaterial
var touch_id := -1

func _ready() -> void:
    light = ShaderMaterial.new()
    light.shader = preload("res://lantern.gdshader")
    lamp.material = light
    lamp.visible = false
    if OS.has_feature("web"):
        bridge = JavaScriptBridge.get_interface("LanternMine")
    else:
        # 可在桌面编辑器里预览营地动画，游戏输入与规则由网页端提供。
        scene = {"mine":false,"wins":1,"charm":1,"built":3,"tier":2,"pack":1,"lamp":2,"suit":0,"steady":false}

func _process(dt: float) -> void:
    if bridge == null:
        clock += dt
        queue_redraw()
        return
    var packet: String = bridge.advance()
    if packet.is_empty():
        return
    var data = JSON.parse_string(packet)
    if typeof(data) != TYPE_DICTIONARY:
        return
    scene = data
    var size := Vector2(scene.w,scene.h)
    if size != extent or get_window().size != Vector2i(size):
        extent = size
        get_window().size = Vector2i(size)
    clock = float(scene.time)
    lamp.visible = scene.mine
    if scene.mine:
        if scene.has("map"):
            terrain = scene.map
            variants = scene.variations
            carts = scene.carts
        camera = Vector2(scene.cx,scene.cy)
        hero = Vector2(scene.x,scene.y)
        lamp.size = extent
        light.set_shader_parameter("extent",extent)
        light.set_shader_parameter("center",hero)
        light.set_shader_parameter("radius",float(scene.radius))
        light.set_shader_parameter("wound",float(scene.flash))
        tick_effects(float(scene.dt))
    else:
        effects.clear()
    queue_redraw()

func _draw() -> void:
    if scene.is_empty():
        return
    if scene.mine:
        if not terrain.is_empty():
            draw_shaft()
    else:
        draw_camp()

func key_name(code: int) -> String:
    match code:
        KEY_UP: return "ArrowUp"
        KEY_DOWN: return "ArrowDown"
        KEY_LEFT: return "ArrowLeft"
        KEY_RIGHT: return "ArrowRight"
        KEY_ENTER, KEY_KP_ENTER: return "Enter"
        KEY_ESCAPE: return "Escape"
        KEY_SPACE: return "Space"
    if code >= KEY_A and code <= KEY_Z:
        return "Key" + String.chr(code)
    if code >= KEY_1 and code <= KEY_3:
        return "Digit" + String.chr(code)
    return ""

func send_point(action: String, p: Vector2, index: int, touch: bool) -> void:
    var size := get_viewport_rect().size
    bridge.point(action,p.x/size.x,p.y/size.y,index,touch)

func _input(event: InputEvent) -> void:
    if bridge == null:
        return
    if event is InputEventKey and not (event.ctrl_pressed or event.alt_pressed or event.meta_pressed):
        var code: String = key_name(event.physical_keycode if event.physical_keycode else event.keycode)
        if not code.is_empty():
            bridge.key(code,event.pressed,event.echo)
    elif event is InputEventScreenTouch:
        if event.pressed and touch_id == -1:
            touch_id = event.index
            send_point("down",event.position,event.index,true)
        elif not event.pressed and touch_id == event.index:
            send_point("cancel" if event.canceled else "up",event.position,event.index,true)
            touch_id = -1
    elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
        send_point("down" if event.pressed else "up",event.position,0,false)
    elif event is InputEventMouseMotion:
        send_point("move",event.position,0,false)

func part(source: Rect2, top: Vector2, size := Vector2.ZERO, color := Color.WHITE) -> void:
    var dst: Vector2 = source.size if size == Vector2.ZERO else size
    draw_texture_rect_region(atlas,Rect2(top.round(),dst.round()),source,color)

func icon(id: int, at: Vector2, scale_by := 1.0, color := Color.WHITE) -> void:
    var side := Vector2.ONE * 64.0 * scale_by
    part(Rect2((id % 32)*64,336+floori(id/32.0)*64,64,64),at-side/2.0,side,color)

func point(i: int) -> Vector2:
    return Vector2(i % COLS, floori(i/float(COLS))) * CELL + Vector2(12,12) - camera

func draw_miner(at: Vector2, scale_by: float) -> void:
    var face := 0
    var frame := int(sin(clock*3.0) < 0)
    if scene.mine:
        face = int(scene.facing)
        if scene.walking:
            frame = 2 + int(clock*6.0)%2
        if scene.swing > 0:
            frame = clampi(4 + floori((0.28-scene.swing)*21.4),4,9)
    var offset := Vector2((face*10+frame)*48,640+(int(scene.suit)*5+int(scene.tier))*48)
    var side := Vector2.ONE*48.0*scale_by
    part(Rect2(offset,Vector2(48,48)),at-side*0.5,side)
    # 背包与灯帽按等级独立叠加，动画与挥镐保持同步。
    var levels := [int(scene.pack)-1,int(scene.lamp)+3 if scene.lamp>0 else -1]
    for row: int in levels:
        if row >= 0:
            var overlay := Rect2((face*10+frame)*32,1840+row*24,32,24)
            part(overlay,at-Vector2(16,14)*scale_by,overlay.size*scale_by)

func draw_camp() -> void:
    var center := Vector2(roundf(extent.x/2.0),roundf(extent.y*0.54))
    var wide := minf(117.0,floorf(extent.x*0.30))
    var left := center-Vector2(wide,0)
    var right := center+Vector2(wide,0)
    var span := minf(800.0,maxf(280.0,extent.x))
    var tx := 1584.0-span/2.0
    part(Rect2(tx,0,span,170),Vector2.ZERO,Vector2(extent.x,center.y))
    part(Rect2(tx,170,span,160),Vector2(0,center.y),Vector2(extent.x,extent.y-center.y))
    var moon := Vector2(maxf(21.0,center.x-wide*1.27),center.y*(0.265 if extent.x<290.0 else 0.36))
    part(Rect2(1280,464,112,112),moon-Vector2(56,56))
    var built := int(scene.built)
    part(Rect2(192,464,128,112),left-Vector2(64,70))
    part(Rect2(320,464,128,112),right-Vector2(64,72))
    part(Rect2(1040,464,144,176),right-Vector2(108,-7),Vector2(144,maxf(137.0,extent.y-center.y)))
    icon(12 if scene.wins == 0 else 14,right+Vector2(-13,49))
    for sign_x in [-1.0,1.0]:
        var edge := center+Vector2(sign_x*(wide+59),87)
        part(Rect2(448,464,96,144),edge-Vector2(48,135))
        icon(36,left+Vector2(sign_x*30,-9))
        icon(36,right+Vector2(sign_x*26,-5))
    if built & 1:
        icon(23,left+Vector2(28,29))
        icon(38,left+Vector2(27,16))
    if built & 2:
        part(Rect2(768,464,128,112),right-Vector2(64,84))
    if built & 4:
        icon(16,left+Vector2(10,48))
    if built & 8:
        part(Rect2(640,464,128,112),left-Vector2(64,90))
    var prev := left+Vector2(26,-27)
    for j in range(-3,4):
        var pos := center+Vector2(j*(wide-26)*0.25,-27+14*(1.0-j*j/16.0))
        draw_line(prev,pos,Color("#241827"),1.0)
        prev = pos
    draw_line(prev,right+Vector2(-26,-27),Color("#241827"),1.0)
    for j in range(-3,4):
        icon(57,center+Vector2(j*(wide-26)*0.25,-26+14*(1.0-j*j/16.0)),0.62)
    for j in 7:
        var progress := fmod(j*5.0+clock*6.0,35.0)
        draw_circle(left+Vector2(-16+progress*0.52+sin(progress/3.0)*2,-53-progress),2+progress/8.0,Color("#ebc9c533"))
    icon(28 + int(clock*9.0)%8,center+Vector2(-27,39))
    draw_miner(center+Vector2(9,35),2.0)
    if scene.charm >= 0:
        icon(4+int(scene.charm),center+Vector2(54 if wide>91 else 42,30+sin(clock*2.6)*2))
    for j in 26:
        var x := fmod(j*91.2,extent.x)+sin(clock+j)*5
        if sin(clock*1.8+j)>0.3:
            draw_rect(Rect2(x,center.y+fmod(j*23.8,67.0)+sin(clock+j)*3,1,1),GOLD)
    var title := Vector2(center.x,center.y*0.465)
    part(Rect2(0,464,184,64),title-Vector2(92,37))
    icon(52,title+Vector2(65*sin(floor(clock/2.0)*2.5),-23+sin(clock*2.0)*2))

func draw_shaft() -> void:
    draw_rect(Rect2(Vector2.ZERO,extent),Color("#090817"))
    var lo := Vector2i((camera/24.0).floor()).max(Vector2i.ZERO)
    var hi := Vector2i(((camera+extent+Vector2(0,6))/24.0).ceil()).min(Vector2i(COLS,ROWS))
    for row in range(lo.y,hi.y):
        for col in range(lo.x,hi.x):
            var i := row*COLS+col
            var p := point(i)
            if p.distance_squared_to(hero)>pow(float(scene.radius)+24.0,2): continue
            var t := int(terrain[i])
            var z := clampi(floori((row-2)/16.0),0,3)
            var v := int(variants[i])
            part(Rect2(z*288+v*24,maxi(0,t)*30,24,30),p-Vector2(12,18))
            if t<=0:
                if terrain[i-COLS]>0:
                    draw_rect(Rect2(p-Vector2(12,12),Vector2(24,4)),Color("#0d091b55"))
                if col==15 and row>=3 and row<6: icon(22,p)
                if t==-3: icon(8+z,p+Vector2(0,-2+sin(clock*4)*2))
                elif t==-1: icon(20,p)
                elif t==-2: icon(21,p)
                elif v<3 and terrain[i-1]>0: icon(24+z,p+Vector2(-5,3))
                elif v==7 and row>6 and terrain[i-COLS]>0: icon(36,p+Vector2(0,-6))
            elif t<10 and t>1:
                if sin(clock*2.5+v*9+i)>0.84: icon(52,p-Vector2(3,11),0.6)
                if t==scene.job: icon(51,p+Vector2(7,-13))
    for cart in carts:
        var p := point(int(cart[0]))
        for x in range(-2,3): icon(39,p+Vector2(24*x,0))
        icon(12+int(cart[1]),p+Vector2(0,3))
    for k in 4:
        var i := int(scene.seams[k])
        if i>=0 and not (int(scene.finds)&(1<<k)):
            icon(k,point(i)-Vector2(0,7))
    for crack in scene.cracks:
        var p := point(int(crack[0]))
        icon(48,p-Vector2(0,5))
        draw_rect(Rect2(p+Vector2(-9,5),Vector2(18,3)),Color("#181024"))
        draw_rect(Rect2(p+Vector2(-8,6),Vector2(16*crack[1],1)),GOLD)
    var home := point(int(scene.home))
    part(Rect2(544,464,96,96),home-Vector2(48,64))
    for step in scene.path:
        if step!=scene.home: icon(56 if scene.guided else 55,point(int(step)))
    if scene.echo>=0: icon(37,point(int(scene.echo))-Vector2(6,6))
    if scene.fall>=0:
        var p := point(int(scene.fall))
        for d in [Vector2.ZERO,Vector2.UP,Vector2.DOWN,Vector2.LEFT,Vector2.RIGHT]:
            icon(54,p+d*24,1.0,Color(1,1,1,0.85+0.15*sin(clock*10)))
        icon(49,p-Vector2(0,17))
    elif scene.target>=0:
        var p := point(int(scene.target))
        for k in 4:
            var progress := fmod(clock*0.7+k*0.25,1.0)
            var dot := hero.lerp(p,progress)
            draw_rect(Rect2(dot,Vector2(2,2)),MINT)
    if scene.focus>=0:
        var i := int(scene.focus)
        var focus := point(i)-Vector2(0,5 if terrain[i]>0 else 0)
        icon(53,focus)
        if scene.guide: icon(50,focus-Vector2(0,18+sin(clock*5.0)))
    draw_miner(hero,1.0)
    if scene.charm>=0:
        icon(4+int(scene.charm),hero+Vector2(17*cos(clock*2.0),10*sin(clock*2.0)-4),0.52)
    show_effects()

func tick_effects(dt: float) -> void:
    for item in scene.fx:
        var pos := point(int(item[0]))+camera
        for n in int(item[2]):
            effects.append({"kind":0,"p":pos,"velocity":Vector2(randf_range(-40,40),randf_range(-64,-8)),"color":Color(item[1]),"age":0.0,"life":randf_range(0.25,0.46)})
        if item[3]!=0:
            var amount := int(item[3])
            effects.append({"kind":1,"p":pos,"text":("+" if amount>0 else "")+str(amount),"age":0.0,"life":0.74})
        if item[4]>=0:
            effects.append({"kind":2,"p":pos,"ore":int(item[4]),"age":0.0,"life":0.37})
    for j in range(effects.size()-1,-1,-1):
        var fx: Dictionary = effects[j]
        fx.age += dt
        if fx.age>=fx.life:
            effects.remove_at(j)
        elif fx.kind==0:
            fx.p += fx.velocity*dt
            fx.velocity.y += 198.0*dt

func show_effects() -> void:
    for fx in effects:
        var p: Vector2 = fx.p-camera
        var f: float = fx.age/fx.life
        if fx.kind==0:
            draw_rect(Rect2(p,Vector2(2,2)),fx.color)
        elif fx.kind==1:
            var text: String = fx.text
            var top := p-Vector2(2*text.length(),14+sin(f*PI/2)*12)
            for n in text.length():
                var digit := 10 if text[n]=="+" else (11 if text[n]=="-" else int(text[n]))
                part(Rect2(1200+digit*4,464,3,5),top+Vector2(n*4,0))
        else:
            icon(40+int(fx.ore),p.lerp(hero,f*f)-Vector2(0,6+16*sin(f*PI)),0.45)
