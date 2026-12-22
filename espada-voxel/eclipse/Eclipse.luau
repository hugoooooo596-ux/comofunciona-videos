--!nonstrict
-- Eclipse (ModuleScript): transforma la espada desde el centro hacia fuera. Llamar desde el cliente para que vaya fluido.
--   local Eclipse = require(ruta.Eclipse)
--   Eclipse.Preparar(modelo)     -- la deja en la espada normal
--   Eclipse.Transformar(modelo)  -- normal -> Eclipse (fase 2)
--   Eclipse.Corona(modelo)       -- Eclipse -> Corona (fase 3)

local CONFIG = {
	APERTURA = 0.5, -- segundos con el eclipse abierto antes de estallar
	ENTRE_ANILLOS = 0.13, -- retraso entre un anillo de materia y el siguiente
	CRECER = 0.38, -- lo que tarda cada anillo en salir
	ESQUIRLAS = 16,
	CENTRO_Y = 4.455 - 1.0175, -- del centro de la guarda al centro del eclipse (studs, sin escalar)
}

local TweenService = game:GetService("TweenService")
local Eclipse = {}
local datos = setmetatable({}, { __mode = "k" }) -- tamaños y posiciones finales de cada modelo

local function leer(modelo)
	if datos[modelo] then
		return datos[modelo]
	end
	local escala = modelo:GetAttribute("EclipseEscala")
	assert(escala, "Primero lanza MontarEclipse sobre este modelo")
	local d = { anillos = {}, brillos = {}, centro = CFrame.new(0, CONFIG.CENTRO_Y * escala, 0), vfx = modelo:FindFirstChild("VFX") }
	for _, p in modelo:GetDescendants() do
		if p:IsA("BasePart") then
			local n = tonumber(string.match(p.Name, "Materia_(%d)")) or (if string.find(p.Name, "Grietas") then 5 else nil)
			if n then
				local w = p:FindFirstChild("SoldaduraEclipse")
				table.insert(d.anillos, { pieza = p, soldadura = w, orden = n, tam = p.Size, c0 = w.C0 })
			elseif string.find(p.Name, "Neon") then
				table.insert(d.brillos, p)
			end
		end
	end
	datos[modelo] = d
	return d
end

local function emisores(d, nombre, encendido)
	for _, e in d.vfx:GetDescendants() do
		if e:IsA("ParticleEmitter") and e.Name == nombre then
			e.Enabled = encendido
		end
	end
end

local function lanzar(d, nombre, n)
	d.vfx.Centro[nombre]:Emit(n)
end

function Eclipse.Preparar(modelo)
	local d = leer(modelo)
	for _, a in d.anillos do
		a.pieza.Transparency = 1
		a.pieza.Size = a.tam * 0.05
		a.soldadura.C0 = d.centro
	end
	for _, p in d.brillos do
		p.Transparency = 1
	end
	for _, n in { "Llama", "Sombra", "Corona" } do
		emisores(d, n, false)
	end
end

function Eclipse.Transformar(modelo)
	local d = leer(modelo)
	Eclipse.Preparar(modelo)
	lanzar(d, "Apertura", 1)
	task.wait(CONFIG.APERTURA)
	for _, p in d.brillos do
		p.Transparency = 0
	end
	lanzar(d, "Onda", 1)
	lanzar(d, "Esquirlas", CONFIG.ESQUIRLAS)
	for _, a in d.anillos do
		task.delay((a.orden - 1) * CONFIG.ENTRE_ANILLOS, function()
			a.pieza.Transparency = 0
			local info = TweenInfo.new(CONFIG.CRECER, Enum.EasingStyle.Back, Enum.EasingDirection.Out)
			TweenService:Create(a.pieza, info, { Size = a.tam }):Play()
			TweenService:Create(a.soldadura, info, { C0 = a.c0 }):Play()
		end)
	end
	task.wait(4 * CONFIG.ENTRE_ANILLOS + CONFIG.CRECER)
	emisores(d, "Sombra", true)
end

function Eclipse.Corona(modelo)
	local d = leer(modelo)
	emisores(d, "Sombra", false)
	lanzar(d, "Esquirlas", CONFIG.ESQUIRLAS)
	lanzar(d, "Corona", 1)
	emisores(d, "Corona", true)
	emisores(d, "Llama", true)
end

return Eclipse
