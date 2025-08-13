import React, { useMemo, useState } from "react";
import { Download, Filter, RefreshCw, SlidersHorizontal, Info, Search, Leaf, Sun, Droplets } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

// ------------------------------------------------------------
// Klimaatmaatregelen Planner – single-file React component
// - Filters op thema (Hitte/Water/Sociaal) en aanbrenglocatie (Dak/Gevel/Ramen/Balkon)
// - Zoekfunctie, sortering, en weging van parameters met sliders
// - Live totaalscore per maatregel (incl. omkering waar "minder is beter")
// - CSV export van de tabel (gefilterd)
// - Ontworpen met Tailwind + shadcn/ui
// ------------------------------------------------------------

// Typen
 type Theme = "Hitte" | "Water" | "Sociaal" | "Hitte+Water" | "Hitte+Sociaal" | "Water+Sociaal" | "Alle";
 type Place = "Dak" | "Gevel" | "Ramen" | "Balkon" | "Gevel/Dak" | "Gevel/Tuin" | "Dak/Installaties" | "Gevel/Buitenruimte" | "Alle";
 type Measure = {
  id: string;
  maatregel: string;
  thema: Theme;
  locatie: Place;
  params: {
    impact: number; // Klimaatadaptatie-impact (1-5)
    multifunctionaliteit: number; // (1-5)
    levensduur: number; // in jaren (10/15/20/25)
    onderhoud: number; // Onderhoudsgevoeligheid (1-5) -> lager is beter
    capex: number; // Investeringskosten (1-5) -> lager is beter
    opex: number; // Operationele kosten (1-5) -> lager is beter
    cost_m2: number; // Kosten per m² (25-300)
    besparingen: number; // Potentiële besparingen (1-5)
    subsidies: number; // Beschikbaarheid subsidies/financiering (1-5)
    complexiteit: number; // Complexiteit van implementatie (1-5) -> lager is beter
    tijdsduur: number; // Tijdsduur uitvoering (1-5) -> lager is beter
    compatibiliteit: number; // Compatibiliteit met bestaand vastgoed (1-5)
    betrokkenheid: number; // Bewonersbetrokkenheid mogelijk (1-5)
    cohesie: number; // Versterking sociale cohesie (1-5)
    inclusie: number; // Toegankelijkheid/inclusiviteit (1-5)
    acceptatie: number; // Bewonersacceptatie (1-5)
    educatie: number; // Educatieve waarde (1-5)
  };
 };

 // Demo-dataset (alleen OP/AAN de gebouwschil)
 const DATA: Measure[] = [
  { id: "m1", maatregel: "Gevelgroen / groene gevelsystemen", thema: "Hitte+Water", locatie: "Gevel", params: { impact: 4, multifunctionaliteit: 3, levensduur: 20, onderhoud: 3, capex: 3, opex: 2, cost_m2: 120, besparingen: 2, subsidies: 4, complexiteit: 2, tijdsduur: 2, compatibiliteit: 4, betrokkenheid: 4, cohesie: 4, inclusie: 4, acceptatie: 4, educatie: 4 }},
  { id: "m2", maatregel: "Groene daken (extensief)", thema: "Hitte+Water", locatie: "Dak", params: { impact: 4, multifunctionaliteit: 3, levensduur: 20, onderhoud: 2, capex: 3, opex: 2, cost_m2: 75,  besparingen: 2, subsidies: 4, complexiteit: 2, tijdsduur: 2, compatibiliteit: 4, betrokkenheid: 3, cohesie: 3, inclusie: 4, acceptatie: 4, educatie: 3 }},
  { id: "m3", maatregel: "Groene daken (intensief – daktuin)", thema: "Hitte+Water+Sociaal" as Theme, locatie: "Dak", params: { impact: 5, multifunctionaliteit: 5, levensduur: 25, onderhoud: 3, capex: 4, opex: 3, cost_m2: 180, besparingen: 2, subsidies: 4, complexiteit: 4, tijdsduur: 4, compatibiliteit: 3, betrokkenheid: 5, cohesie: 5, inclusie: 4, acceptatie: 4, educatie: 5 }},
  { id: "m4", maatregel: "Reflecterende dakbedekking (cool roof)", thema: "Hitte", locatie: "Dak", params: { impact: 3, multifunctionaliteit: 1, levensduur: 15, onderhoud: 2, capex: 2, opex: 1, cost_m2: 35,  besparingen: 2, subsidies: 3, complexiteit: 1, tijdsduur: 1, compatibiliteit: 5, betrokkenheid: 1, cohesie: 1, inclusie: 3, acceptatie: 4, educatie: 2 }},
  { id: "m5", maatregel: "Buiten zonwering (screens/luifels)", thema: "Hitte", locatie: "Gevel", params: { impact: 4, multifunctionaliteit: 1, levensduur: 15, onderhoud: 3, capex: 3, opex: 2, cost_m2: 140, besparingen: 2, subsidies: 2, complexiteit: 2, tijdsduur: 2, compatibiliteit: 4, betrokkenheid: 2, cohesie: 2, inclusie: 3, acceptatie: 4, educatie: 2 }},
  { id: "m6", maatregel: "Zonwerende beglazing (HR++/coating)", thema: "Hitte", locatie: "Ramen", params: { impact: 3, multifunctionaliteit: 1, levensduur: 20, onderhoud: 2, capex: 3, opex: 1, cost_m2: 150, besparingen: 2, subsidies: 3, complexiteit: 2, tijdsduur: 2, compatibiliteit: 3, betrokkenheid: 1, cohesie: 1, inclusie: 3, acceptatie: 4, educatie: 2 }},
  { id: "m7", maatregel: "Ventilatieluiken (nachtkoeling)", thema: "Hitte", locatie: "Ramen", params: { impact: 3, multifunctionaliteit: 1, levensduur: 20, onderhoud: 2, capex: 2, opex: 1, cost_m2: 60,  besparingen: 1, subsidies: 2, complexiteit: 2, tijdsduur: 1, compatibiliteit: 4, betrokkenheid: 2, cohesie: 1, inclusie: 3, acceptatie: 4, educatie: 2 }},
  { id: "m8", maatregel: "Verticale buitenjaloezieën", thema: "Hitte", locatie: "Gevel", params: { impact: 4, multifunctionaliteit: 1, levensduur: 15, onderhoud: 3, capex: 3, opex: 2, cost_m2: 130, besparingen: 2, subsidies: 2, complexiteit: 2, tijdsduur: 2, compatibiliteit: 4, betrokkenheid: 1, cohesie: 1, inclusie: 3, acceptatie: 4, educatie: 2 }},
  { id: "m9", maatregel: "Schaduwdoeken op galerijen/balkons", thema: "Hitte+Sociaal", locatie: "Balkon", params: { impact: 3, multifunctionaliteit: 2, levensduur: 10, onderhoud: 3, capex: 2, opex: 2, cost_m2: 45,  besparingen: 1, subsidies: 2, complexiteit: 1, tijdsduur: 1, compatibiliteit: 4, betrokkenheid: 3, cohesie: 3, inclusie: 4, acceptatie: 4, educatie: 2 }},
  { id: "m10", maatregel: "Lichte gevelverf / verkoelende coating", thema: "Hitte", locatie: "Gevel", params: { impact: 2, multifunctionaliteit: 1, levensduur: 10, onderhoud: 2, capex: 1, opex: 1, cost_m2: 20,  besparingen: 1, subsidies: 2, complexiteit: 1, tijdsduur: 1, compatibiliteit: 5, betrokkenheid: 1, cohesie: 1, inclusie: 3, acceptatie: 4, educatie: 2 }},
  { id: "m11", maatregel: "Overstekken/luifels bij entrees", thema: "Hitte+Sociaal", locatie: "Gevel", params: { impact: 3, multifunctionaliteit: 2, levensduur: 20, onderhoud: 2, capex: 2, opex: 1, cost_m2: 110, besparingen: 1, subsidies: 2, complexiteit: 2, tijdsduur: 2, compatibiliteit: 4, betrokkenheid: 2, cohesie: 3, inclusie: 4, acceptatie: 4, educatie: 2 }},
  { id: "m12", maatregel: "Zonnepanelen als schaduwconstructie", thema: "Hitte+Sociaal", locatie: "Dak", params: { impact: 3, multifunctionaliteit: 3, levensduur: 20, onderhoud: 2, capex: 3, opex: 1, cost_m2: 160, besparingen: 5, subsidies: 4, complexiteit: 3, tijdsduur: 3, compatibiliteit: 3, betrokkenheid: 2, cohesie: 2, inclusie: 3, acceptatie: 4, educatie: 3 }},
  { id: "m13", maatregel: "Waterretentiedak (blauw-groen)", thema: "Water+Hitte", locatie: "Dak", params: { impact: 5, multifunctionaliteit: 4, levensduur: 25, onderhoud: 3, capex: 4, opex: 2, cost_m2: 190, besparingen: 2, subsidies: 4, complexiteit: 4, tijdsduur: 4, compatibiliteit: 3, betrokkenheid: 3, cohesie: 3, inclusie: 3, acceptatie: 4, educatie: 4 }},
  { id: "m14", maatregel: "Opstaande dakranden (tijdelijke opslag)", thema: "Water", locatie: "Dak", params: { impact: 3, multifunctionaliteit: 1, levensduur: 20, onderhoud: 2, capex: 1, opex: 1, cost_m2: 18,  besparingen: 1, subsidies: 2, complexiteit: 1, tijdsduur: 1, compatibiliteit: 4, betrokkenheid: 1, cohesie: 1, inclusie: 3, acceptatie: 4, educatie: 2 }},
  { id: "m15", maatregel: "Slimme regenwatersturing (smart roof)", thema: "Water", locatie: "Dak", params: { impact: 4, multifunctionaliteit: 2, levensduur: 20, onderhoud: 3, capex: 3, opex: 2, cost_m2: 55,  besparingen: 2, subsidies: 3, complexiteit: 3, tijdsduur: 2, compatibiliteit: 3, betrokkenheid: 2, cohesie: 2, inclusie: 3, acceptatie: 3, educatie: 3 }},
  { id: "m16", maatregel: "Overstortvoorziening (gecontroleerd)", thema: "Water", locatie: "Gevel/Dak", params: { impact: 3, multifunctionaliteit: 1, levensduur: 20, onderhoud: 2, capex: 2, opex: 1, cost_m2: 30,  besparingen: 1, subsidies: 2, complexiteit: 2, tijdsduur: 1, compatibiliteit: 4, betrokkenheid: 1, cohesie: 1, inclusie: 3, acceptatie: 4, educatie: 2 }},
  { id: "m17", maatregel: "Bladvangers / gootfilters", thema: "Water", locatie: "Gevel", params: { impact: 2, multifunctionaliteit: 1, levensduur: 15, onderhoud: 2, capex: 1, opex: 1, cost_m2: 8,   besparingen: 1, subsidies: 1, complexiteit: 1, tijdsduur: 1, compatibiliteit: 5, betrokkenheid: 2, cohesie: 1, inclusie: 3, acceptatie: 4, educatie: 2 }},
  { id: "m18", maatregel: "Groene gevel met waterbuffering", thema: "Water+Hitte", locatie: "Gevel", params: { impact: 4, multifunctionaliteit: 3, levensduur: 20, onderhoud: 3, capex: 3, opex: 2, cost_m2: 140, besparingen: 1, subsidies: 4, complexiteit: 3, tijdsduur: 2, compatibiliteit: 3, betrokkenheid: 4, cohesie: 4, inclusie: 4, acceptatie: 4, educatie: 4 }},
  { id: "m19", maatregel: "Capillaire irrigatie gevelgroen", thema: "Water", locatie: "Gevel", params: { impact: 3, multifunctionaliteit: 2, levensduur: 15, onderhoud: 3, capex: 2, opex: 2, cost_m2: 25,  besparingen: 1, subsidies: 3, complexiteit: 2, tijdsduur: 1, compatibiliteit: 4, betrokkenheid: 3, cohesie: 3, inclusie: 4, acceptatie: 4, educatie: 3 }},
  { id: "m20", maatregel: "Collectieve daktuin (zitten/ontmoeten)", thema: "Sociaal+Hitte", locatie: "Dak", params: { impact: 4, multifunctionaliteit: 4, levensduur: 20, onderhoud: 3, capex: 4, opex: 3, cost_m2: 200, besparingen: 1, subsidies: 4, complexiteit: 4, tijdsduur: 4, compatibiliteit: 3, betrokkenheid: 5, cohesie: 5, inclusie: 4, acceptatie: 4, educatie: 5 }},
  { id: "m21", maatregel: "Bewonersinitiatieven geveltuinen", thema: "Sociaal+Hitte", locatie: "Gevel", params: { impact: 3, multifunctionaliteit: 3, levensduur: 15, onderhoud: 3, capex: 2, opex: 1, cost_m2: 50,  besparingen: 1, subsidies: 4, complexiteit: 1, tijdsduur: 2, compatibiliteit: 5, betrokkenheid: 5, cohesie: 5, inclusie: 4, acceptatie: 5, educatie: 4 }},
  { id: "m22", maatregel: "Educatieve gevel/dakprojecten (QR)", thema: "Sociaal", locatie: "Gevel/Dak", params: { impact: 2, multifunctionaliteit: 2, levensduur: 10, onderhoud: 2, capex: 1, opex: 1, cost_m2: 10,  besparingen: 1, subsidies: 3, complexiteit: 1, tijdsduur: 1, compatibiliteit: 5, betrokkenheid: 4, cohesie: 3, inclusie: 4, acceptatie: 4, educatie: 5 }},
  { id: "m23", maatregel: "Nestkasten / insectenhotels (gevel)", thema: "Sociaal", locatie: "Gevel", params: { impact: 2, multifunctionaliteit: 2, levensduur: 10, onderhoud: 2, capex: 1, opex: 1, cost_m2: 12,  besparingen: 1, subsidies: 3, complexiteit: 1, tijdsduur: 1, compatibiliteit: 5, betrokkenheid: 4, cohesie: 3, inclusie: 4, acceptatie: 5, educatie: 4 }},
  { id: "m24", maatregel: "Kleur- en belevingsgevel (co-creatie)", thema: "Sociaal", locatie: "Gevel", params: { impact: 2, multifunctionaliteit: 2, levensduur: 10, onderhoud: 2, capex: 1, opex: 1, cost_m2: 20,  besparingen: 1, subsidies: 2, complexiteit: 1, tijdsduur: 1, compatibiliteit: 5, betrokkenheid: 4, cohesie: 4, inclusie: 4, acceptatie: 4, educatie: 4 }},
  { id: "m25", maatregel: "Toegankelijke dakentrees/liften", thema: "Sociaal", locatie: "Dak/Installaties", params: { impact: 2, multifunctionaliteit: 2, levensduur: 20, onderhoud: 3, capex: 4, opex: 3, cost_m2: 220, besparingen: 1, subsidies: 3, complexiteit: 4, tijdsduur: 4, compatibiliteit: 3, betrokkenheid: 2, cohesie: 3, inclusie: 5, acceptatie: 3, educatie: 3 }},
  { id: "m26", maatregel: "Zonnepanelen (opbrengst → buurtgroen)", thema: "Sociaal+Hitte", locatie: "Dak", params: { impact: 3, multifunctionaliteit: 3, levensduur: 20, onderhoud: 2, capex: 3, opex: 1, cost_m2: 160, besparingen: 5, subsidies: 4, complexiteit: 3, tijdsduur: 3, compatibiliteit: 4, betrokkenheid: 2, cohesie: 3, inclusie: 3, acceptatie: 4, educatie: 3 }},
  { id: "m27", maatregel: "Groene muren – kunstproject", thema: "Sociaal", locatie: "Gevel", params: { impact: 2, multifunctionaliteit: 2, levensduur: 10, onderhoud: 2, capex: 1, opex: 1, cost_m2: 30,  besparingen: 1, subsidies: 3, complexiteit: 1, tijdsduur: 1, compatibiliteit: 5, betrokkenheid: 4, cohesie: 4, inclusie: 4, acceptatie: 4, educatie: 4 }},
];

// Default wegingen (som ≈ 100, maar we schalen bij berekening.)
const DEFAULT_WEIGHTS = {
  impact: 12,
  multifunctionaliteit: 8,
  levensduur: 5,
  onderhoud: 6,
  capex: 8,
  opex: 5,
  cost_m2: 6,
  besparingen: 8,
  subsidies: 5,
  complexiteit: 6,
  tijdsduur: 5,
  compatibiliteit: 6,
  betrokkenheid: 6,
  cohesie: 10,
  inclusie: 4,
  acceptatie: 4,
  educatie: 4,
};

// Helpers
function normalize(value: number, min: number, max: number) { return (value - min) / (max - min || 1); }
function downloadCSV(filename: string, rows: any[]) {
  const headers = Object.keys(rows[0]);
  const csv = [headers.join(",")]
    .concat(rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? "")).join(",")))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
}

export default function KlimaatMaatregelenPlanner() {
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState<Theme>("Alle");
  const [place, setPlace] = useState<Place>("Alle");
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);
  const [sortKey, setSortKey] = useState<keyof typeof DEFAULT_WEIGHTS | "score">("score");
  const [onlySocial, setOnlySocial] = useState(false);

  const filtered = useMemo(() => {
    return DATA.filter((m) => {
      const matchQuery = m.maatregel.toLowerCase().includes(query.toLowerCase());
      const matchTheme = theme === "Alle" ? true : m.thema.includes(theme === "Hitte+Water" || theme === "Hitte+Sociaal" || theme === "Water+Sociaal" ? "" : theme);
      const matchPlace = place === "Alle" ? true : m.locatie.includes(place.replace("Alle", ""));
      const socialGate = onlySocial ? (m.params.cohesie >= 3 && m.params.betrokkenheid >= 3) : true;
      return matchQuery && matchTheme && matchPlace && socialGate;
    });
  }, [query, theme, place, onlySocial]);

  const scored = useMemo(() => {
    const totalW = Object.values(weights).reduce((a, b) => a + b, 0);
    return filtered.map((m) => {
      const p = m.params;
      // Normalisaties (1-5), met inversie waar "lager is beter" (onderhoud, capex, opex, complexiteit, tijdsduur, cost_m2)
      const costM2Norm = 1 + 4 * (1 - normalize(p.cost_m2, 25, 300)); // schaal 1-5
      const norm = {
        impact: p.impact,
        multifunctionaliteit: p.multifunctionaliteit,
        levensduur: (p.levensduur === 25 ? 5 : p.levensduur === 20 ? 4 : p.levensduur === 15 ? 3 : 2),
        onderhoud: 6 - p.onderhoud,
        capex: 6 - p.capex,
        opex: 6 - p.opex,
        cost_m2: costM2Norm,
        besparingen: p.besparingen,
        subsidies: p.subsidies,
        complexiteit: 6 - p.complexiteit,
        tijdsduur: 6 - p.tijdsduur,
        compatibiliteit: p.compatibiliteit,
        betrokkenheid: p.betrokkenheid,
        cohesie: p.cohesie,
        inclusie: p.inclusie,
        acceptatie: p.acceptatie,
        educatie: p.educatie,
      } as Record<keyof typeof DEFAULT_WEIGHTS, number>;
      const score = (Object.entries(weights) as [keyof typeof DEFAULT_WEIGHTS, number][]) 
        .reduce((acc, [k, w]) => acc + (norm[k] * w), 0) / totalW;
      return { ...m, score: Number(score.toFixed(2)), norm };
    }).sort((a, b) => b.score - a.score);
  }, [filtered, weights]);

  const exportRows = scored.map((s) => ({
    Maatregel: s.maatregel,
    Thema: s.thema,
    Aanbrenglocatie: s.locatie,
    Score: s.score,
    KlimaatadaptatieImpact: s.norm.impact,
    Multifunctionaliteit: s.norm.multifunctionaliteit,
    Levensduur: s.norm.levensduur,
    Onderhoudsgevoeligheid: s.norm.onderhoud,
    Investeringskosten: s.norm.capex,
    OperationeleKosten: s.norm.opex,
    KostenPerM2: s.norm.cost_m2,
    BesparingenPotentieel: s.norm.besparingen,
    Subsidies: s.norm.subsidies,
    Complexiteit: s.norm.complexiteit,
    Tijdsduur: s.norm.tijdsduur,
    Compatibiliteit: s.norm.compatibiliteit,
    Bewonersbetrokkenheid: s.norm.betrokkenheid,
    SocialeCohesie: s.norm.cohesie,
    Inclusiviteit: s.norm.inclusie,
    Bewonersacceptatie: s.norm.acceptatie,
    EducatieveWaarde: s.norm.educatie,
  }));

  const themeIcon = (th: string) => th.includes("Hitte") ? <Sun className="w-4 h-4"/> : th.includes("Water") ? <Droplets className="w-4 h-4"/> : <Leaf className="w-4 h-4"/>;

  return (
    <div className="mx-auto max-w-7xl p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Klimaatmaatregelen Planner</h1>
          <p className="text-sm text-muted-foreground">Rangschik maatregelen <span className="font-medium">op/aan de gebouwschil</span> voor hitte, water en sociaal – met weging en filters.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => downloadCSV("maatregelen_gefilterd.csv", exportRows)}>
            <Download className="mr-2 h-4 w-4"/> Export CSV
          </Button>
          <Button variant="secondary" onClick={() => { setWeights(DEFAULT_WEIGHTS); }}>
            <RefreshCw className="mr-2 h-4 w-4"/> Reset weging
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="border rounded-2xl shadow-sm">
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="col-span-1">
              <label className="text-xs uppercase text-muted-foreground">Zoek</label>
              <div className="relative mt-1">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground"/>
                <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Zoek maatregel..." className="pl-8"/>
              </div>
            </div>
            <div>
              <label className="text-xs uppercase text-muted-foreground">Thema</label>
              <Select value={theme} onValueChange={(v:any)=>setTheme(v)}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Alle"/></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Alle">Alle</SelectItem>
                  <SelectItem value="Hitte">Hitte</SelectItem>
                  <SelectItem value="Water">Water</SelectItem>
                  <SelectItem value="Sociaal">Sociaal</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs uppercase text-muted-foreground">Aanbrenglocatie</label>
              <Select value={place} onValueChange={(v:any)=>setPlace(v)}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Alle"/></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Alle">Alle</SelectItem>
                  <SelectItem value="Dak">Dak</SelectItem>
                  <SelectItem value="Gevel">Gevel</SelectItem>
                  <SelectItem value="Ramen">Ramen</SelectItem>
                  <SelectItem value="Balkon">Balkon</SelectItem>
                  <SelectItem value="Gevel/Dak">Gevel/Dak</SelectItem>
                  <SelectItem value="Dak/Installaties">Dak/Installaties</SelectItem>
                  <SelectItem value="Gevel/Buitenruimte">Gevel/Buitenruimte</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-2">
              <Checkbox id="onlySocial" checked={onlySocial} onCheckedChange={(v:any)=>setOnlySocial(Boolean(v))} />
              <label htmlFor="onlySocial" className="text-sm">Alleen maatregelen met <span className="font-medium">hoge sociale waarde</span></label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Weging */}
      <Card className="border rounded-2xl shadow-sm">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center gap-2"><SlidersHorizontal className="w-4 h-4"/><h2 className="font-semibold">Parameterweging</h2></div>
          <Tabs defaultValue="impact">
            <TabsList className="grid grid-cols-4">
              <TabsTrigger value="impact">Impact</TabsTrigger>
              <TabsTrigger value="kosten">Kosten</TabsTrigger>
              <TabsTrigger value="uitvoer">Uitvoerbaarheid</TabsTrigger>
              <TabsTrigger value="sociaal">Sociaal</TabsTrigger>
            </TabsList>
            <TabsContent value="impact" className="space-y-4 mt-4">
              {(["impact","multifunctionaliteit","levensduur","onderhoud"] as const).map((k)=> (
                <WeightRow key={k} label={labelOf(k)} value={weights[k]} onChange={(v)=>setWeights({...weights,[k]:v})} />
              ))}
            </TabsContent>
            <TabsContent value="kosten" className="space-y-4 mt-4">
              {(["capex","opex","cost_m2","besparingen","subsidies"] as const).map((k)=> (
                <WeightRow key={k} label={labelOf(k)} value={weights[k]} onChange={(v)=>setWeights({...weights,[k]:v})} />
              ))}
            </TabsContent>
            <TabsContent value="uitvoer" className="space-y-4 mt-4">
              {(["complexiteit","tijdsduur","compatibiliteit"] as const).map((k)=> (
                <WeightRow key={k} label={labelOf(k)} value={weights[k]} onChange={(v)=>setWeights({...weights,[k]:v})} />
              ))}
            </TabsContent>
            <TabsContent value="sociaal" className="space-y-4 mt-4">
              {(["betrokkenheid","cohesie","inclusie","acceptatie","educatie"] as const).map((k)=> (
                <WeightRow key={k} label={labelOf(k)} value={weights[k]} onChange={(v)=>setWeights({...weights,[k]:v})} />
              ))}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="grid grid-cols-1 gap-4">
        {scored.map((m) => (
          <Card key={m.id} className="rounded-2xl border shadow-sm hover:shadow-md transition">
            <CardContent className="p-4">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-semibold">{m.maatregel}</h3>
                    <Badge variant="secondary" className="gap-1">{themeIcon(m.thema)}<span>{m.thema}</span></Badge>
                    <Badge>{m.locatie}</Badge>
                  </div>
                  <div className="text-sm text-muted-foreground flex items-center gap-2">
                    <Info className="w-4 h-4"/> 
                    <span>Totaalscore: <span className="font-semibold">{m.score}</span></span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Kpi label="Impact" value={m.norm.impact}/>
                  <Kpi label="Multi" value={m.norm.multifunctionaliteit}/>
                  <Kpi label="Cohesie" value={m.norm.cohesie}/>
                  <Kpi label="Compat." value={m.norm.compatibiliteit}/>
                  <Kpi label="CapEx" value={m.norm.capex}/>
                  <Kpi label="Opex" value={m.norm.opex}/>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <footer className="text-xs text-muted-foreground pt-2 pb-6">© {new Date().getFullYear()} Klimaatmaatregelen Planner · Ontworpen voor corporatiecomplexen (alleen op/aan de gebouwschil)</footer>
    </div>
  );
}

function labelOf(k: keyof typeof DEFAULT_WEIGHTS) {
  const map: Record<keyof typeof DEFAULT_WEIGHTS, string> = {
    impact: "Klimaatadaptatie-impact",
    multifunctionaliteit: "Multifunctionaliteit",
    levensduur: "Levensduur",
    onderhoud: "Onderhoudsgevoeligheid (lager is beter)",
    capex: "Investeringskosten (lager is beter)",
    opex: "Operationele kosten (lager is beter)",
    cost_m2: "Kosten per m² (lager is beter)",
    besparingen: "Potentiële besparingen",
    subsidies: "Beschikbaarheid subsidies/financiering",
    complexiteit: "Complexiteit implementatie (lager is beter)",
    tijdsduur: "Tijdsduur uitvoering (lager is beter)",
    compatibiliteit: "Compatibiliteit met bestaand vastgoed",
    betrokkenheid: "Bewonersbetrokkenheid mogelijk",
    cohesie: "Versterking sociale cohesie",
    inclusie: "Toegankelijkheid / inclusiviteit",
    acceptatie: "Bewonersacceptatie",
    educatie: "Educatieve waarde",
  };
  return map[k];
}

function WeightRow({ label, value, onChange }: { label: string; value: number; onChange: (v:number)=>void }){
  return (
    <div className="flex items-center gap-4">
      <div className="w-64 text-sm">{label}</div>
      <div className="flex-1 px-2">
        <Slider value={[value]} min={0} max={12} step={1} onValueChange={(v)=>onChange(v[0])}/>
      </div>
      <div className="w-10 text-right text-sm tabular-nums">{value}</div>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: number | string }){
  return (
    <div className="px-3 py-1 rounded-full bg-muted text-sm tabular-nums flex items-center gap-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}
