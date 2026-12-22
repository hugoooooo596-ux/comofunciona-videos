--!nonstrict
-- MontarVFX: pone los VFX de partículas a la espada importada (fase2_antimagia.fbx o fase3_aura.fbx).
-- Uso en Studio: 1) importa el FBX  2) sube las texturas de la carpeta "texturas" y pega aquí sus IDs
--                3) selecciona el modelo en el Explorer  4) pega este script en la Command Bar y dale a Enter.
-- Se puede volver a lanzar: borra los VFX anteriores y los crea de nuevo.

local CONFIG = {
	TEXTURAS = { -- IDs de tus imágenes subidas
		Fuego = "rbxassetid://0", -- fuego.png (flipbook 8x8)
		Fuego2 = "rbxassetid://0", -- fuego2.png (flipbook 8x8)
		Antimagia = "rbxassetid://0", -- antimagia.png (flipbook 8x8)
		Antimagia2 = "rbxassetid://0", -- antimagia2.png (flipbook 8x8)
		Rayos = "rbxassetid://0", -- rayos.png (flipbook 4x4)
		Chispa = "rbxassetid://0", -- chispa.png
		Brillo = "rbxassetid://0", -- brillo.png
		Onda = "rbxassetid://0", -- onda.png
	},
	FASE = 0, -- 0 = la detecta por el nombre del modelo; 2 = solo antimagia; 3 = antimagia + aura roja
	INTENSIDAD = 1, -- multiplica la cantidad de partículas (0.5 para móviles flojos)
	LUZ = true, -- luz roja que ilumina alrededor (solo fase 3)
	CARPETA = "VFX", -- nombre de la carpeta que se crea dentro del modelo
}

-- Contorno de la hoja gigante: {lado, x, y, largo} en studs, con el origen en el agarre y +Y hacia la punta
local BORDES = {
	{-1, 2.365, 0.165, 0.77},
	{-1, 2.310, 0.935, 0.77},
	{-1, 2.255, 1.705, 0.77},
	{-1, 2.145, 2.475, 0.77},
	{-1, 2.200, 3.245, 0.77},
	{-1, 2.090, 4.015, 0.77},
	{-1, 2.035, 4.785, 0.77},
	{-1, 2.145, 5.555, 0.77},
	{-1, 1.925, 6.325, 0.77},
	{-1, 1.925, 7.095, 0.77},
	{-1, 1.980, 7.865, 0.77},
	{-1, 1.650, 8.635, 0.77},
	{-1, 1.815, 9.405, 0.77},
	{-1, 1.870, 10.175, 0.77},
	{-1, 1.870, 10.945, 0.77},
	{-1, 1.210, 11.715, 0.77},
	{-1, 0.660, 12.485, 0.77},
	{-1, 0.110, 13.255, 0.77},
	{1, 2.640, 0.165, 0.77},
	{1, 2.145, 0.935, 0.77},
	{1, 2.200, 1.705, 0.77},
	{1, 2.200, 2.475, 0.77},
	{1, 2.200, 3.245, 0.77},
	{1, 2.145, 4.015, 0.77},
	{1, 2.145, 4.785, 0.77},
	{1, 2.035, 5.555, 0.77},
	{1, 1.980, 6.325, 0.77},
	{1, 1.925, 7.095, 0.77},
	{1, 2.035, 7.865, 0.77},
	{1, 1.925, 8.635, 0.77},
	{1, 1.980, 9.405, 0.77},
	{1, 1.870, 10.175, 0.77},
	{1, 1.650, 10.945, 0.77},
	{1, 1.155, 11.715, 0.77},
	{1, 0.605, 12.485, 0.77},
	{1, 0.110, 13.255, 0.77},
}
local GUARDA_Y, GUARDA_ALTO = 1.0175, 0.4950 -- centro y alto de la guarda: sirven para colocar y escalar

local modelo = game:GetService("Selection"):Get()[1]
assert(modelo and modelo:IsA("Model"), "Selecciona primero el modelo de la espada")

local guarda
for _, d in modelo:GetDescendants() do
	if d:IsA("BasePart") and string.match(d.Name, "^F%d_Guarda") then
		guarda = d
	end
end
assert(guarda, "No encuentro la pieza F2_Guarda / F3_Guarda dentro del modelo")

local fase = CONFIG.FASE
if fase == 0 then
	fase = tonumber(string.match(guarda.Name, "^F(%d)")) or 3
end
assert(fase >= 2, "La fase 1 es la espada normal: no lleva VFX")

local escala = guarda.Size.Y / GUARDA_ALTO
local origen = guarda.CFrame * CFrame.new(0, -GUARDA_Y * escala, 0)

local vieja = modelo:FindFirstChild(CONFIG.CARPETA)
if vieja then
	vieja:Destroy()
end
local carpeta = Instance.new("Folder")
carpeta.Name = CONFIG.CARPETA
carpeta.Parent = modelo

-- ---------- utilidades
local function curva(puntos)
	local t = {}
	for _, p in puntos do
		table.insert(t, NumberSequenceKeypoint.new(p[1], p[2], p[3] or 0))
	end
	return NumberSequence.new(t)
end

local function rango(a, b)
	return NumberRange.new(a, b)
end

local function pieza(nombre, tam, cf)
	local p = Instance.new("Part")
	p.Name = nombre
	p.Size = tam * escala
	p.CFrame = origen * cf
	p.Transparency = 1
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.Massless = true
	p.Anchored = guarda.Anchored
	p.Parent = carpeta
	local w = Instance.new("WeldConstraint")
	w.Part0 = guarda
	w.Part1 = p
	w.Parent = p
	return p
end

local function emisor(padre, nombre, props)
	local e = Instance.new("ParticleEmitter")
	e.Name = nombre
	e.LightInfluence = 0
	e.EmissionDirection = Enum.NormalId.Top
	for k, v in props do
		e[k] = v
	end
	e.Rate *= CONFIG.INTENSIDAD
	e.Parent = padre
	return e
end

local function flipbook(props, rejilla, modo)
	props.FlipbookLayout = rejilla
	props.FlipbookMode = modo
	return props
end

local T, G8, G4 = CONFIG.TEXTURAS, Enum.ParticleFlipbookLayout.Grid8x8, Enum.ParticleFlipbookLayout.Grid4x4
local UNAVEZ, AZAR = Enum.ParticleFlipbookMode.OneShot, Enum.ParticleFlipbookMode.Random
local BLANCO = ColorSequence.new(Color3.new(1, 1, 1))

-- ---------- bordes: antimagia negra (fases 2 y 3), fuego rojo (fase 3) y chispas
for i, b in BORDES do
	local lado, x, y, largo = b[1], b[2], b[3], b[4]
	local punta = y > 11
	-- la pieza se inclina un poco hacia fuera para que las llamas se abran
	local cf = CFrame.new(lado * (x - 0.25), y, 0) * CFrame.Angles(0, 0, -lado * math.rad(punta and 6 or 16))
	local p = pieza(string.format("Borde_%02d", i), Vector3.new(0.45, largo, 0.5), cf)

	emisor(p, "Antimagia", flipbook({
		Texture = if i % 2 == 0 then T.Antimagia else T.Antimagia2,
		Color = BLANCO,
		LightEmission = 0, -- mezcla normal: así el negro se ve negro
		Rate = 4,
		Lifetime = rango(0.75, 1.25),
		Speed = rango(1.2 * escala, 2.4 * escala),
		SpreadAngle = Vector2.new(10, 10),
		Size = curva({ { 0, 1.7 * escala, 0.4 * escala }, { 1, 2.9 * escala, 0.5 * escala } }),
		Transparency = curva({ { 0, 0 }, { 1, 0 } }), -- la textura ya se desvanece sola
		Squash = curva({ { 0, 0.15 }, { 1, 0.15 } }),
		Orientation = Enum.ParticleOrientation.VelocityParallel,
		ZOffset = 0.45 * escala,
		LockedToPart = false,
	}, G8, UNAVEZ))

	if fase >= 3 then
		emisor(p, "Fuego", flipbook({
			Texture = if i % 2 == 0 then T.Fuego else T.Fuego2,
			Color = BLANCO,
			LightEmission = 1, -- aditivo: brilla
			Brightness = 2.2,
			Rate = 5,
			Lifetime = rango(0.6, 1.05),
			Speed = rango(1.8 * escala, 3.3 * escala),
			SpreadAngle = Vector2.new(14, 14),
			Size = curva({ { 0, 2.4 * escala, 0.6 * escala }, { 1, 4 * escala, 0.8 * escala } }),
			Transparency = curva({ { 0, 0 }, { 1, 0 } }),
			Squash = curva({ { 0, 0.25 }, { 1, 0.25 } }),
			Orientation = Enum.ParticleOrientation.VelocityParallel,
			ZOffset = -0.35 * escala,
			LockedToPart = false,
		}, G8, UNAVEZ))
	end

	emisor(p, "Chispas", {
		Texture = T.Chispa,
		Color = BLANCO,
		LightEmission = 1,
		Brightness = 4,
		Rate = if fase >= 3 then 2.2 else 0.5,
		Lifetime = rango(0.7, 1.9),
		Speed = rango(1.2 * escala, 4.2 * escala),
		SpreadAngle = Vector2.new(35, 35),
		Acceleration = Vector3.new(0, 0.8 * escala, 0),
		Drag = 0.5,
		Size = curva({ { 0, 0.26 * escala, 0.1 * escala }, { 1, 0.08 * escala } }),
		Squash = curva({ { 0, 1 }, { 1, 1 } }),
		Transparency = curva({ { 0, 1 }, { 0.12, 0 }, { 1, 1 } }),
		Orientation = Enum.ParticleOrientation.VelocityParallel,
		ZOffset = 0.3 * escala,
	})
end

-- ---------- rayos por las dos caras de la hoja
for _, z in { 0.55, -0.55 } do
	local p = pieza("Rayos", Vector3.new(2.4, 11, 0.05), CFrame.new(0, 6.8, z))
	emisor(p, "Rayos", flipbook({
		Texture = T.Rayos,
		Color = BLANCO,
		LightEmission = 1,
		Brightness = 4,
		Rate = if fase >= 3 then 5 else 0.8,
		Lifetime = rango(0.13, 0.26),
		Speed = rango(0.01, 0.01),
		Rotation = rango(-20, 20),
		Size = curva({ { 0, 3.8 * escala, 1.4 * escala }, { 1, 4.1 * escala, 1.4 * escala } }),
		Transparency = curva({ { 0, 0 }, { 0.35, 0 }, { 0.45, 0.75 }, { 0.55, 0.1 }, { 1, 1 } }),
		ZOffset = 0.2 * escala,
		LockedToPart = true,
	}, G4, AZAR))
end

-- ---------- halo, luz y golpe de activación (fase 3)
if fase >= 3 then
	local centro = pieza("Centro", Vector3.new(1, 1, 1), CFrame.new(0, 6.5, 0))
	emisor(centro, "Halo", {
		Texture = T.Brillo,
		Color = ColorSequence.new(Color3.fromRGB(255, 20, 28)),
		LightEmission = 1,
		Rate = 6,
		Lifetime = rango(0.7, 1.2),
		Speed = rango(0, 0),
		Size = curva({ { 0, 10 * escala, 2 * escala }, { 1, 10 * escala, 2 * escala } }),
		Transparency = curva({ { 0, 1 }, { 0.5, 0.86 }, { 1, 1 } }),
		ZOffset = -0.8 * escala,
		LockedToPart = true,
	})
	-- Estos dos no emiten solos: lánzalos al activar el aura con  Onda:Emit(1)  y  Estallido:Emit(120)
	emisor(centro, "Onda", {
		Texture = T.Onda,
		Color = BLANCO,
		LightEmission = 1,
		Brightness = 3,
		Rate = 0,
		Lifetime = rango(0.7, 0.7),
		Speed = rango(0, 0),
		Size = curva({ { 0, 0 }, { 0.2, 5 * escala }, { 0.5, 8.5 * escala }, { 1, 10 * escala } }),
		Transparency = curva({ { 0, 0 }, { 0.5, 0.6 }, { 1, 1 } }),
		LockedToPart = true,
	})
	emisor(centro, "Estallido", {
		Texture = T.Chispa,
		Color = BLANCO,
		LightEmission = 1,
		Brightness = 4,
		Rate = 0,
		Lifetime = rango(0.5, 1.4),
		Speed = rango(6 * escala, 22 * escala),
		SpreadAngle = Vector2.new(180, 180),
		Drag = 2.4,
		Size = curva({ { 0, 0.32 * escala, 0.1 * escala }, { 1, 0 } }),
		Squash = curva({ { 0, 1.5 }, { 1, 0.5 } }),
		Orientation = Enum.ParticleOrientation.VelocityParallel,
	})
	if CONFIG.LUZ then
		local luz = Instance.new("PointLight")
		luz.Color = Color3.fromRGB(255, 25, 30)
		luz.Brightness = 3
		luz.Range = math.min(60, 22 * escala)
		luz.Shadows = false
		luz.Parent = centro
	end
end

-- ---------- materiales de la espada
for _, d in modelo:GetDescendants() do
	if d:IsA("BasePart") and not d:IsDescendantOf(carpeta) then
		if string.find(d.Name, "Neon") or string.find(d.Name, "Grietas") then
			d.Material = Enum.Material.Neon
			d.Color = if fase >= 3 then Color3.fromRGB(255, 30, 26) else Color3.fromRGB(150, 8, 10)
		elseif string.find(d.Name, "Materia") then
			d.Material = Enum.Material.SmoothPlastic
			d.Color = Color3.fromRGB(4, 3, 5)
		end
	end
end

print(string.format("VFX montados: fase %d, %d emisores, escala %.2f", fase, (function()
	local n = 0
	for _, d in carpeta:GetDescendants() do
		if d:IsA("ParticleEmitter") then
			n += 1
		end
	end
	return n
end)(), escala))
