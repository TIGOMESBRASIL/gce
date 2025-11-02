import express from "express";
import ee from "@google/earthengine";
import fs from "fs";

const app = express();
const port = process.env.PORT || 8080;

const privateKey = JSON.parse(fs.readFileSync("service-account-key.json"));

ee.data.authenticateViaPrivateKey(privateKey, () => {
  ee.initialize(null, null, () => {
    console.log("✅ Earth Engine inicializado com sucesso!");
  }, (err) => {
    console.error("Erro ao inicializar Earth Engine:", err);
  });
}, (err) => {
  console.error("Erro na autenticação:", err);
});

app.get("/api/ndvi", async (req, res) => {
  const { lat, lng } = req.query;

  if (!lat || !lng) {
    return res.status(400).json({ error: "Informe lat e lng na URL" });
  }

  try {
    const point = ee.Geometry.Point([parseFloat(lng), parseFloat(lat)]);
    const image = ee.ImageCollection("MODIS/061/MOD13A2")
      .filterBounds(point)
      .sort("system:time_start", false)
      .first()
      .select("NDVI");

    const ndvi = await image.reduceRegion({
      reducer: ee.Reducer.mean(),
      geometry: point,
      scale: 1000
    }).getInfo();

    res.json({
      lat,
      lng,
      ndvi,
      message: "NDVI calculado com sucesso"
    });
  } catch (err) {
    console.error("Erro NDVI:", err);
    res.status(500).json({ error: "Falha ao calcular NDVI", details: err });
  }
});

app.get("/", (req, res) => {
  res.send("🌱 API Earth Engine NDVI rodando com sucesso!");
});

app.listen(port, () => {
  console.log(`🚀 Servidor iniciado na porta ${port}`);
});