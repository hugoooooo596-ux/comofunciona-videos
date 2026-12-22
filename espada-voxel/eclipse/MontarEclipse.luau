--!nonstrict
-- MontarEclipse: prepara la espada importada (fase3_corona.fbx) para poder transformarla desde el centro.
-- Uso en Studio: 1) importa fase3_corona.fbx  2) sube las texturas y pega sus IDs aquí
--                3) selecciona el modelo  4) pega este script en la Command Bar.
-- Después usa el ModuleScript "Eclipse" para transformarla. Se puede volver a lanzar sin problema.

local CONFIG = {
	TEXTURAS = {
		Llama1 = "rbxassetid://0", -- llama1.png (flipbook 4x4)
		Llama2 = "rbxassetid://0", -- llama2.png (flipbook 4x4)
		Sombra = "rbxassetid://0", -- sombra.png (flipbook 4x4)
		Esquirla = "rbxassetid://0", -- esquirla.png
		Eclipse = "rbxassetid://0", -- eclipse.png
		Anillo = "rbxassetid://0", -- anillo.png
	},
	COLOR_MATERIA = Color3.fromRGB(23, 20, 48),
	COLOR_BRILLO = Color3.fromRGB(255, 120, 40),
	CARPETA = "VFX",
}

local GUARDA_Y, GUARDA_ALTO, CENTRO_Y = 1.0175, 0.495, 4.455 -- medidas del modelo original en studs
-- pocos puntos alrededor del centro: {ángulo, distancia, tamaño de llama}
local ANCLAS = {
	{ -20, 2.9, 2.7 }, { 14, 3.5, 3.6 }, { 44, 2.9, 3.4 }, { 68, 3.6, 3.8 },
	{ 200, 2.9, 2.7 }, { 166, 3.5, 3.6 }, { 136, 2.9, 3.4 }, { 112, 3.6, 3.8 },
	{ 80, 6.4, 3.6 }, { 100, 6.4, 3.6 },
}

local modelo = game:GetService("Selection"):Get()[1]
assert(modelo and modelo:IsA("Model"), "Selecciona primero el modelo de la espada")
local guarda
for _, d in modelo:GetDescendants() do
	if d:IsA("BasePart") and string.match(d.Name, "^F3_Guarda") then
		guarda = d
	end
end
assert(guarda, "No encuentro F3_Guarda: importa fase3_corona.fbx")

local vieja = modelo:FindFirstChild(CONFIG.CARPETA)
if vieja then
	vieja:Destroy()
end
local carpeta = Instance.new("Folder")
carpeta.Name = CONFIG.CARPETA
carpeta.Parent = modelo

local escala = guarda.Size.Y / GUARDA_ALTO
local origen = guarda.CFrame * CFrame.new(0, -GUARDA_Y * escala, 0)

local function soldar(p)
	local w = p:FindFirstChild("SoldaduraEclipse") or Instance.new("Weld")
	w.Name = "SoldaduraEclipse"
	w.Part0 = guarda
	w.Part1 = p
	w.C0 = guarda.CFrame:ToObjectSpace(p.CFrame)
	w.C1 = CFrame.new()
	w.Parent = p
end

-- piezas de la espada: material, color y soldadura a la guarda
for _, d in modelo:GetDescendants() do
	if d:IsA("BasePart") and d ~= guarda then
		if string.find(d.Name, "Neon") or string.find(d.Name, "Grietas") then
			d.Material = Enum.Material.Neon
			d.Color = CONFIG.COLOR_BRILLO
		elseif string.find(d.Name, "Materia") then
			d.Material = Enum.Material.SmoothPlastic
			d.Color = CONFIG.COLOR_MATERIA
		end
		soldar(d)
	end
end

local function curva(puntos)
	local t = {}
	for _, p in puntos do
		table.insert(t, NumberSequenceKeypoint.new(p[1], p[2]))
	end
	return NumberSequence.new(t)
end

local function pieza(nombre, cf)
	local p = Instance.new("Part")
	p.Name = nombre
	p.Size = Vector3.new(0.3, 0.3, 0.3) * escala
	p.CFrame = origen * cf
	p.Transparency = 1
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.Massless = true
	p.Anchored = guarda.Anchored
	p.Parent = carpeta
	soldar(p)
	return p
end

local OPACO = curva({ { 0, 0 }, { 1, 0 } })
local function emisor(padre, nombre, props)
	local e = Instance.new("ParticleEmitter")
	e.Name = nombre
	e.LightInfluence = 0
	e.LightEmission = 0 -- color plano, como pintado
	e.Transparency = OPACO
	e.EmissionDirection = Enum.NormalId.Top
	e.Enabled = false -- los enciende el módulo Eclipse
	for k, v in props do
		e[k] = v
	end
	e.Parent = padre
end

local G4, UNAVEZ = Enum.ParticleFlipbookLayout.Grid4x4, Enum.ParticleFlipbookMode.OneShot
local T = CONFIG.TEXTURAS
for i, a in ANCLAS do
	local ang, d, tam = math.rad(a[1]), a[2], a[3] * escala
	local x = math.cos(ang) * d * (if d > 5 then 0.35 else 1)
	local dx, dy = math.cos(ang) * 0.75, math.sin(ang) * 0.5 + 0.75
	local cf = CFrame.new(x, CENTRO_Y + math.sin(ang) * d, 0) * CFrame.Angles(0, 0, math.atan2(dy, dx) - math.pi / 2)
	local p = pieza(string.format("Ancla_%02d", i), cf)
	emisor(p, "Llama", {
		Texture = if i % 2 == 0 then T.Llama1 else T.Llama2,
		FlipbookLayout = G4,
		FlipbookMode = UNAVEZ,
		Rate = 2,
		Lifetime = NumberRange.new(0.95, 1.25),
		Speed = NumberRange.new(0.6 * escala, 1.1 * escala),
		Size = curva({ { 0, tam * 0.8 }, { 0.25, tam }, { 1, tam } }),
		Orientation = Enum.ParticleOrientation.VelocityParallel,
		ZOffset = -0.6 * escala,
	})
	if i % 2 == 1 then
		emisor(p, "Sombra", {
			Texture = T.Sombra,
			FlipbookLayout = G4,
			FlipbookMode = UNAVEZ,
			Rate = 0.85,
			Lifetime = NumberRange.new(1.2, 1.6),
			Speed = NumberRange.new(0.6 * escala, 1.1 * escala),
			Size = curva({ { 0, tam * 0.6 }, { 0.25, tam * 0.75 }, { 1, tam * 0.75 } }),
			Orientation = Enum.ParticleOrientation.VelocityParallel,
			ZOffset = -0.4 * escala,
		})
	end
end

local centro = pieza("Centro", CFrame.new(0, CENTRO_Y, 0))
local QUIETO = NumberRange.new(0, 0)
emisor(centro, "Apertura", { -- el eclipse pequeño que se abre delante de la hoja
	Texture = T.Eclipse, Rate = 0, Lifetime = NumberRange.new(0.5, 0.5), Speed = QUIETO, LockedToPart = true,
	Size = curva({ { 0, 0 }, { 0.4, 2.4 * escala }, { 0.6, 2.1 * escala }, { 1, 2.1 * escala } }), ZOffset = 1.4 * escala,
})
emisor(centro, "Onda", { -- anillo que sale disparado hacia fuera
	Texture = T.Anillo, Rate = 0, Lifetime = NumberRange.new(0.8, 0.8), Speed = QUIETO, LockedToPart = true, RotSpeed = NumberRange.new(40, 40),
	Size = curva({ { 0, 2 * escala }, { 0.2, 12 * escala }, { 0.55, 16 * escala }, { 1, 0 } }), ZOffset = -1.6 * escala,
})
emisor(centro, "Corona", { -- eclipse fijo detrás de la espada
	Texture = T.Eclipse, Rate = 1, Lifetime = NumberRange.new(1.05, 1.05), Speed = QUIETO, LockedToPart = true,
	Size = curva({ { 0, 11.2 * escala }, { 0.5, 11.4 * escala }, { 1, 11.2 * escala } }), ZOffset = -1.6 * escala,
})
emisor(centro, "Esquirlas", {
	Texture = T.Esquirla, Rate = 0, Lifetime = NumberRange.new(0.35, 0.6), Speed = NumberRange.new(11 * escala, 20 * escala),
	SpreadAngle = Vector2.new(180, 180), Drag = 2.2, Orientation = Enum.ParticleOrientation.VelocityParallel,
	Size = curva({ { 0, 1.4 * escala }, { 1, 0 } }), ZOffset = 0.4 * escala,
})

modelo:SetAttribute("EclipseEscala", escala)
print(string.format("Eclipse montado: %d anclas, escala %.2f. Usa el módulo Eclipse para transformarla.", #ANCLAS, escala))
