
// ==========================================
// GJEOPORTALI I GJAKOVES
// Autor: Lisi Doli
// GeoServer + OpenLayers
// ==========================================
// ==========================================
// SISTEMI KOORDINATIV KOSOVAREF01
// EPSG:9141
// ==========================================

proj4.defs(
    "EPSG:9141",
    "+proj=tmerc +lat_0=0 +lon_0=21 +k=0.9999 +x_0=7500000 +y_0=0 +ellps=GRS80 +units=m +no_defs"
);

ol.proj.proj4.register(proj4);

console.log("KosovaRef01 u regjistrua me sukses.");
// Pastrimi automatik i adreses
const cleanURL = new URL(window.location.href);

if (cleanURL.searchParams.has("utm_source")) {
    cleanURL.searchParams.delete("utm_source");

    window.history.replaceState(
        null,
        "",
        cleanURL.toString()
    );
}

// ==========================================
// ADRESA E GEOSERVER-IT
// ==========================================

const WMS_URL = "/geoserver/gjakova/wms";

// ==========================================
// HARTAT BAZE
// ==========================================

// OpenStreetMap
const osm = new ol.layer.Tile({
    source: new ol.source.OSM({
        url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        crossOrigin: "anonymous",
        maxZoom: 19
    }),
    visible: false
});

// Harta satelitore Esri
const satellite = new ol.layer.Tile({
    source: new ol.source.XYZ({
        url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        attributions: "Imagery © Esri",
        crossOrigin: "anonymous",
        maxZoom: 19
    }),
    visible: true
});

// ==========================================
// PAMJA FILLESTARE E GJAKOVES
// ==========================================

const initialCenter = ol.proj.fromLonLat([
    20.43,
    42.38
]);

const initialZoom = 12;

// ==========================================
// KRIJIMI I HARTES
// ==========================================

const map = new ol.Map({

    target: "map",

    layers: [
        osm,
        satellite
    ],

    view: new ol.View({

        center: initialCenter,

        zoom: initialZoom,

        minZoom: 5,

        maxZoom: 22

    })

});

// Raportimi i gabimeve te hartave baze

osm.getSource().on("tileloaderror", function() {

    console.warn(
        "OpenStreetMap: pllaka e hartës nuk u ngarkua."
    );

});

satellite.getSource().on("tileloaderror", function() {

    console.warn(
        "Esri: pllaka e hartës nuk u ngarkua."
    );

});

// ==========================================
// SHKALLA GRAFIKE
// ==========================================

map.addControl(new ol.control.ScaleLine({

    target: document.getElementById("scale"),

    units: "metric"

}));

// ==========================================
// EMRAT E SHTRESAVE NE GEOSERVER
// ==========================================

const layerNames = {

    blloku_para: "blloku_para_store",

    blloku_pas: "blloku_pas",

    parcelat_para: "parcelat_para",

    parcelat_pas: "parcelat_pas",

    rruget: "rruget",

    Lumenjt: "Lumenjt",

    kufiri_zonave: "kufiri_zonave",

    institucionet_publike: "institucionet_publike",

    institucionet_private: "institucionet_private",

    pikat_trigonometrike: "pikat_trigonometrike"

};

const layers = {};

// ==========================================
// RENDITJA E SHTRESAVE
// ==========================================

const layerOrder = [

    "blloku_para",

    "blloku_pas",

    "parcelat_para",

    "parcelat_pas",

    "kufiri_zonave",

    "Lumenjt",

    "rruget",

    "institucionet_publike",

    "institucionet_private",

    "pikat_trigonometrike"

];

// ==========================================
// KRIJIMI I 10 SHTRESAVE WMS
// ==========================================

layerOrder.forEach(function(key, index) {

    const source = new ol.source.ImageWMS({

        url: WMS_URL,

        params: {

            LAYERS: "gjakova:" + layerNames[key],

            STYLES: "",

            FORMAT: "image/png",

            TRANSPARENT: true,

            VERSION: "1.1.1"

        },

        serverType: "geoserver",

        ratio: 1,

        crossOrigin: "anonymous"

    });

    source.on("imageloaderror", function() {

        console.error(
            "Gabim WMS: gjakova:" + layerNames[key]
        );

    });

    const layer = new ol.layer.Image({

        source: source,

        visible: false,

        opacity: 1,

        zIndex: index + 10

    });

    layers[key] = layer;

    map.addLayer(layer);

});

// ==========================================
// AKTIVIZIMI DHE CAKTIVIZIMI I SHTRESAVE
// ==========================================

document.querySelectorAll("[data-layer]")
    .forEach(function(checkbox) {

        checkbox.checked = false;

        checkbox.addEventListener("change", function() {

            const key = this.dataset.layer;

            if (layers[key]) {

                layers[key].setVisible(this.checked);

            }

            closeIdentifyPopup();

            updateLegend();

        });

    });

// ==========================================
// NDRYSHIMI I HARTAVE BAZE
// ==========================================

document.querySelectorAll('input[name="basemap"]')
    .forEach(function(radio) {

        radio.checked = radio.value === "satellite";

        radio.addEventListener("change", function() {

            if (!this.checked) {

                return;

            }

            const selectedMap = this.value;

            osm.setVisible(
                selectedMap === "osm"
            );

            satellite.setVisible(
                selectedMap === "satellite"
            );

            map.updateSize();

        });

    });

// ==========================================
// KOORDINATAT E KURSORIT
// ==========================================

map.on("pointermove", function(event) {

    const coordinates = ol.proj.toLonLat(
        event.coordinate
    );

    document.getElementById("coordinates").textContent =

        "Gjerësia: " +

        coordinates[1].toFixed(6) +

        "° | Gjatësia: " +

        coordinates[0].toFixed(6) +

        "°";

});

// ==========================================
// PAMJA FILLESTARE
// ==========================================

document.getElementById("home")
    .addEventListener("click", function() {

        closeIdentifyPopup();

        map.getView().animate({

            center: initialCenter,

            zoom: initialZoom,

            duration: 700

        });

    });

// ==========================================
// LEGJENDA AUTOMATIKE NGA GEOSERVER
// ==========================================

function updateLegend() {

    const legend = document.getElementById("legend");

    legend.innerHTML = "";

    const activeLayers = document.querySelectorAll(
        "[data-layer]:checked"
    );

    if (activeLayers.length === 0) {

        legend.textContent = "Nuk ka shtresa aktive.";

        return;

    }

    activeLayers.forEach(function(checkbox) {

        const key = checkbox.dataset.layer;

        if (!layerNames[key]) {

            return;

        }

        const container = document.createElement("div");

        container.style.marginBottom = "15px";

        container.style.paddingBottom = "10px";

        container.style.borderBottom = "1px solid #dddddd";

        const title = document.createElement("strong");

        title.textContent =
            checkbox.parentElement.textContent.trim();

        title.style.display = "block";

        title.style.marginBottom = "8px";

        const image = document.createElement("img");

        image.alt = "Legjenda e shtresës";

        image.style.maxWidth = "100%";

        image.style.height = "auto";

        image.style.display = "block";

        const params = new URLSearchParams({

            SERVICE: "WMS",

            REQUEST: "GetLegendGraphic",

            VERSION: "1.0.0",

            FORMAT: "image/png",

            WIDTH: "25",

            HEIGHT: "25",

            LAYER: "gjakova:" + layerNames[key]

        });

        image.src = WMS_URL + "?" + params.toString();

        image.onerror = function() {

            const message = document.createElement("p");

            message.textContent =
                "Legjenda nuk u ngarkua.";

            message.style.color = "#b91c1c";

            image.replaceWith(message);

        };

        container.appendChild(title);

        container.appendChild(image);

        legend.appendChild(container);

    });

}

// ==========================================
// IDENTIFIKIMI I 10 SHTRESAVE
// ==========================================

const identifyFields = {

    // Parcelat para komasacionit

    parcelat_para: {

        title: "Parcela para komasacionit",

        fields: {

            Text: "Numri i parcelës",

            Shape_Area: "Sipërfaqja",

            Shape_Leng: "Perimetri",

            Sip_HA: "Sip_HA",

            OBJECTID: "ID e objektit"

        }

    },

    // Parcelat pas komasacionit

    parcelat_pas: {

        title: "Parcela pas komasacionit",

        fields: {

            Text: "Numri i parcelës",

            Shape_Area: "Sipërfaqja",

            Shape_Leng: "Perimetri",

            Sip_HA: "Sip_HA",

            OBJECTID: "ID e objektit"

        }

    },

    // Blloqet para komasacionit

    blloku_para: {

        title: "Blloku para komasacionit",

        fields: {

            Emri_Bllok: "Emri i bllokut",

            Shape_Area: "Sipërfaqja",

            Shape_Leng: "Perimetri",

            SIP_HA_1: "SIP_HA_1",

            OBJECTID: "ID e bllokut"

        }

    },

    // Blloqet pas komasacionit

    blloku_pas: {

        title: "Blloku pas komasacionit",

        fields: {

            emertimi: "Emri i bllokut",

            Shape_Area: "Sipërfaqja",

            Shape_Leng: "Perimetri",

            sip_ha_1: "sip_ha_1",

            OBJECTID: "ID e bllokut"

        }

    },

    // Rruget

    rruget: {

        title: "Informacionet e rrugës",

        fields: {

            name: "Emri i rrugës",

            Kategoria: "Kategoria",

            Ref: "Referenca",

            Gjatesia_r: "Gjatësia"

        }

    },

    // Lumenjte

    Lumenjt: {

        title: "Informacionet e lumit",

        fields: {

            name: "Emri i lumit",

            fclass: "Kategoria",

            width: "Gjerësia",

            osm_id: "OSM ID"

        }

    },

    // Kufiri i zonave kadastrale

    kufiri_zonave: {

        title: "Zona kadastrale",

        fields: {

            CadastreZ0: "Emri i zonës",

            CadastreZo: "Kodi i zonës",

            Komuna: "Komuna",

            siperfaqja: "Sipërfaqja",

            Shape_Area: "Sipërfaqja e poligonit"

        }

    },

    // Institucionet publike

    institucionet_publike: {

        title: "Institucioni publik",

        fields: {

            Emri: "Emri i institucionit",

            id: "ID e institucionit"

        }

    },

    // Institucionet private

    institucionet_private: {

        title: "Institucioni privat",

        fields: {

            emri: "Emri i institucionit",

            Lloji: "Lloji i institucionit",

            id: "ID e institucionit"

        }

    },

    // Pikat trigonometrike

    pikat_trigonometrike: {

        title: "Pika trigonometrike",

        fields: {

            id: "Numri i pikës",

            Lloji: "Lloji i pikës"

        }

    }

};

// ==========================================
// KRIJIMI I DRITARES INFORMATIVE
// ==========================================

const popupElement =
    document.getElementById("popup");

const popupContent =
    document.getElementById("popup-content");

const popupCloser =
    document.getElementById("popup-closer");

popupElement.style.display = "none";

popupElement.style.position = "relative";

popupElement.style.left = "auto";

popupElement.style.bottom = "auto";

popupElement.style.maxWidth = "340px";

popupElement.style.width = "280px";

popupElement.style.minWidth = "0";

popupElement.style.background = "#ffffff";

popupElement.style.padding = "18px";

popupElement.style.borderRadius = "8px";

popupElement.style.border = "1px solid #cbd5e1";

popupElement.style.boxShadow =
    "0 4px 18px rgba(0,0,0,0.25)";

popupElement.style.color = "#1e293b";

popupContent.style.maxHeight = "350px";

popupContent.style.overflowY = "auto";

popupContent.style.overflowWrap = "anywhere";

popupContent.style.paddingTop = "10px";

popupCloser.style.position = "absolute";

popupCloser.style.top = "5px";

popupCloser.style.right = "8px";

popupCloser.style.cursor = "pointer";

popupCloser.style.zIndex = "1";

// ==========================================
// OVERLAY I OPENLAYERS
// ==========================================

const identifyOverlay = new ol.Overlay({

    element: popupElement,

    positioning: "bottom-center",

    offset: [0, -15],

    stopEvent: true,

    autoPan: {

        animation: {

            duration: 250

        }

    }

});

map.addOverlay(identifyOverlay);

// ==========================================
// GJENDJA E IDENTIFIKIMIT
// ==========================================

let identifyActive = false;

let identifyRequest = 0;

let identifyController = null;

const identifyButton =
    document.getElementById("identify");

identifyButton.setAttribute(
    "aria-pressed",
    "false"
);

// ==========================================
// MBYLLJA E DRITARES INFORMATIVE
// ==========================================

function closeIdentifyPopup() {

    identifyRequest++;

    if (identifyController) {

        identifyController.abort();

        identifyController = null;

    }

    identifyOverlay.setPosition(undefined);

    popupElement.style.display = "none";

    popupContent.replaceChildren();

}

popupCloser.addEventListener("click", function(event) {

    event.preventDefault();

    closeIdentifyPopup();

});

// ==========================================
// AKTIVIZIMI I BUTONIT IDENTIFIKIMI
// ==========================================

function setIdentifyMode(active) {

    identifyActive = active;

    identifyButton.style.backgroundColor =
        active ? "#2563eb" : "";

    identifyButton.style.color =
        active ? "#ffffff" : "";

    identifyButton.setAttribute(
        "aria-pressed",
        String(active)
    );

    map.getTargetElement().style.cursor =
        active ? "crosshair" : "";

    if (!active) {

        closeIdentifyPopup();

    }

}

identifyButton.addEventListener("click", function() {

    setIdentifyMode(!identifyActive);

});

// ==========================================
// PARAQITJA E ATRIBUTEVE
// ==========================================

function renderIdentifyFeature(key, feature) {

    const config = identifyFields[key];

    if (!config) {

        return;

    }

    const properties = feature.properties || {};

    const section = document.createElement("div");

    section.style.marginBottom = "12px";

    section.style.paddingBottom = "10px";

    section.style.borderBottom =
        "2px solid #cbd5e1";

    const heading = document.createElement("h3");

    heading.textContent = config.title;

    heading.style.color = "#1e3a5f";

    heading.style.fontSize = "15px";

    heading.style.margin = "0 0 10px 0";

    section.appendChild(heading);

    let displayedFields = 0;

    Object.entries(config.fields).forEach(
        function([field, label]) {

            const value = properties[field];

            if (
                value === null ||
                value === undefined ||
                value === ""
            ) {

                return;

            }

            const row = document.createElement("div");

            row.style.padding = "7px 0";

            row.style.borderBottom =
                "1px solid #e5e7eb";

            row.style.fontSize = "13px";

            const name = document.createElement("strong");

            name.textContent = label + ": ";

            const content = document.createElement("span");

            const isIdentifier = [

                "OBJECTID",

                "id",

                "osm_id",

                "CadastreZo"

            ].includes(field);

            if (
                typeof value === "number" &&
                !isIdentifier
            ) {

                content.textContent =
                    value.toLocaleString("sq-AL", {

                        maximumFractionDigits: 3

                    });

            } else {

                content.textContent = String(value);

            }

            row.appendChild(name);

            row.appendChild(content);

            section.appendChild(row);

            displayedFields++;

        }
    );

    if (displayedFields === 0) {

        const message = document.createElement("p");

        message.textContent =
            "Objekti nuk ka atribute të plotësuara.";

        section.appendChild(message);

    }

    popupContent.appendChild(section);

}

// ==========================================
// WMS GETFEATUREINFO
// IDENTIFIKIMI ME KLIKIM NE HARTE
// ==========================================

map.on("singleclick", async function(event) {

    if (!identifyActive) {

        return;

    }

    if (identifyController) {

        identifyController.abort();

    }

    identifyController = new AbortController();

    const signal = identifyController.signal;

    const requestId = ++identifyRequest;

    // Identifikohen vetem shtresat aktive

    const activeKeys = layerOrder

        .filter(function(key) {

            return layers[key].getVisible();

        })

        .reverse();

    popupContent.replaceChildren();

    popupElement.style.display = "block";

    if (activeKeys.length === 0) {

        popupContent.textContent =
            "Aktivizoni së paku një shtresë.";

        identifyOverlay.setPosition(event.coordinate);

        return;

    }

    popupContent.textContent =
        "Duke kërkuar informacionet...";

    identifyOverlay.setPosition(event.coordinate);

    const view = map.getView();

    // Kerkesat paralele per shtresat aktive

    const results = await Promise.allSettled(

        activeKeys.map(async function(key) {

            const source = layers[key].getSource();

            const url = source.getFeatureInfoUrl(

                event.coordinate,

                view.getResolution(),

                view.getProjection(),

                {

                    INFO_FORMAT: "application/json",

                    FEATURE_COUNT: 5,

                    BUFFER: 5,

                    PROPERTYNAME: Object.keys(
                        identifyFields[key].fields
                    ).join(",")

                }

            );

            if (!url) {

                throw new Error(
                    "Nuk u krijua kërkesa për " + key
                );

            }

            const response = await fetch(url, {

                signal: signal

            });

            if (!response.ok) {

                throw new Error(

                    "Gabim WMS: " + key +

                    " | HTTP " + response.status

                );

            }

            const data = await response.json();

            if (!Array.isArray(data.features)) {

                throw new Error(
                    "Përgjigje e pavlefshme: " + key
                );

            }

            return {

                key: key,

                features: data.features

            };

        })

    );

    // Shmangia e rezultateve te vjetra

    if (
        requestId !== identifyRequest ||
        !identifyActive
    ) {

        return;

    }

    identifyController = null;

    popupContent.replaceChildren();

    let found = 0;

    let errors = 0;

    results.forEach(function(result) {

        if (result.status === "fulfilled") {

            const key = result.value.key;

            result.value.features.forEach(
                function(feature) {

                    renderIdentifyFeature(
                        key,
                        feature
                    );

                    found++;

                }
            );

        } else {

            errors++;

            console.error(result.reason);

        }

    });

    // Kur nuk gjendet asnje objekt

    if (found === 0) {

        if (errors === activeKeys.length) {

            popupContent.textContent =
                "Informacionet nuk u ngarkuan.";

        } else {

            popupContent.textContent =
                "Nuk u gjet asnjë objekt në shtresat që u përgjigjën.";

        }

    }

    // Paralajmerimi per shtresat me gabime

    if (
        errors > 0 &&
        errors < activeKeys.length
    ) {

        const warning = document.createElement("p");

        warning.textContent =
            "Disa shtresa nuk u përgjigjën.";

        warning.style.color = "#b45309";

        warning.style.fontSize = "12px";

        popupContent.appendChild(warning);

    }

    identifyOverlay.panIntoView({

        margin: 20,

        animation: {

            duration: 250

        }

    });

});

// ==========================================
// MBYLLJA ME TASTIN ESCAPE
// ==========================================

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {

        setIdentifyMode(false);

    }

});

// ==========================================
// PRINTIMI I HARTES
// ==========================================

document.getElementById("print")
    .addEventListener("click", function() {

        window.print();

    });

// ==========================================
// PASTRIMI I SHTRESAVE DHE IDENTIFIKIMIT
// ==========================================

document.getElementById("clear")
    .addEventListener("click", function() {

        document.querySelectorAll("[data-layer]")
            .forEach(function(checkbox) {

                checkbox.checked = false;

            });

        Object.values(layers)
            .forEach(function(layer) {

                layer.setVisible(false);

            });

        setIdentifyMode(false);

        updateLegend();

    });

// ==========================================
// INICIALIZIMI I GJEOPORTALIT
// ==========================================

updateLegend();

window.addEventListener("resize", function() {

    map.updateSize();

});

console.log(
    "Gjeoportali i Gjakovës u inicializua."
);

console.log(
    "Autor: Lisi Doli"
);

console.log(
    "Funksioni GetFeatureInfo u inicializua."
);


// ==========================================
// KERKIMI I PARCELAVE PERMES WFS
// Autor: Lisi Doli
// ==========================================

const WFS_URL = "/geoserver/gjakova/wfs";

const searchSource = new ol.source.Vector();

const searchLayer = new ol.layer.Vector({

    source: searchSource,

    zIndex: 100,

    style: new ol.style.Style({

        fill: new ol.style.Fill({
            color: "rgba(255, 255, 0, 0.40)"
        }),

        stroke: new ol.style.Stroke({
            color: "#ff0000",
            width: 4
        })

    })

});

map.addLayer(searchLayer);

const searchInput =
    document.getElementById("search-input");

const searchButton =
    document.getElementById("search-button");

const searchStatus = document.createElement("div");

searchStatus.style.fontSize = "13px";
searchStatus.style.padding = "8px 0";
searchStatus.style.color = "#1e3a5f";

searchInput.parentElement.after(searchStatus);

let searchRequest = 0;

// ==========================================
// FUNKSIONI I KERKIMIT
// ==========================================

async function searchParcel() {

    const value = searchInput.value.trim().toUpperCase();

    const requestId = ++searchRequest;

    searchSource.clear();

    closeIdentifyPopup();

    if (!value) {

        searchStatus.textContent =
            "Shkruani numrin e parcelës.";

        return;

    }

    if (!/^(?:P-\d+-)?\d+-\d+$/.test(value)) {

        searchStatus.textContent =
            "Formati i numrit nuk është i vlefshëm.";

        return;

    }

    setIdentifyMode(false);

    searchStatus.textContent =
        "Duke kërkuar parcelën...";

    const parts = value.split("-");

    const parcelNumber =
        String(Number(parts[parts.length - 2]));

    const parcelPart =
        String(Number(parts[parts.length - 1]));

    const shortNumber =
        parcelNumber + "-" + parcelPart;

    const paddedNumber =
        parcelNumber.padStart(5, "0") +
        "-" + parcelPart;

const keys = [
    "parcelat_para",
    "parcelat_pas"
].filter(function(key) {
    return layers[key].getVisible();
});

if (keys.length === 0) {
    searchStatus.textContent =
        "Aktivizoni shtresën e parcelave para ose pas komasacionit.";
    return;
}
    const results = await Promise.allSettled(

        keys.map(async function(key) {

            let filter;

            if (key === "parcelat_para") {

                filter =
                    "Text = '" + shortNumber + "'" +
                    " OR Text = '" + paddedNumber + "'";

            } else if (value.startsWith("P-")) {

                filter =
                    "Text = '" + value + "'";

            } else {

                filter =
                    "Text = '" + shortNumber + "'" +
                    " OR Text LIKE '%-" +
                    paddedNumber + "'" +
                    " OR Text LIKE '%-" +
                    shortNumber + "'";

            }

            const params = new URLSearchParams({

                service: "WFS",

                version: "1.0.0",

                request: "GetFeature",

                typeName: "gjakova:" + layerNames[key],

                outputFormat: "application/json",

                srsName: "EPSG:4326",

                CQL_FILTER: filter,

                maxFeatures: "100"

            });

            const response = await fetch(
                WFS_URL + "?" + params.toString()
            );

            if (!response.ok) {

                throw new Error(
                    "Gabim WFS: " + key
                );

            }

            const data = await response.json();

            if (!Array.isArray(data.features)) {

                throw new Error(
                    "Pergjigje e pavlefshme WFS"
                );

            }

            return {
                key: key,
                data: data
            };

        })

    );

    if (requestId !== searchRequest) {
        return;
    }

    let found = 0;
    let errors = 0;

    const foundFeatures = [];

    results.forEach(function(result) {

        if (result.status !== "fulfilled") {

            errors++;

            console.error(result.reason);

            return;

        }

        const key = result.value.key;

        const data = result.value.data;

        if (data.features.length === 0) {
            return;
        }

        const features = new ol.format.GeoJSON()
            .readFeatures(data, {

                dataProjection: "EPSG:4326",

                featureProjection:
                    map.getView().getProjection()

            });

        features.forEach(function(feature) {

            searchSource.addFeature(feature);

        });

        layers[key].setVisible(true);

        const checkbox = document.querySelector(
            '[data-layer="' + key + '"]'
        );

        if (checkbox) {
            checkbox.checked = true;
        }

        data.features.forEach(function(feature) {

            foundFeatures.push({
                key: key,
                feature: feature
            });

        });

        found += features.length;

    });

    updateLegend();

    if (found === 0) {

        searchStatus.textContent = errors
            ? "Kërkimi nuk u përfundua. Kontrolloni WFS."
            : "Parcela nuk u gjet.";

        return;

    }

    searchStatus.textContent =
        "U gjetën " + found + " rezultate." +
        (errors ? " Disa shtresa nuk u përgjigjën." : "");

    const extent = searchSource.getExtent();

    map.getView().fit(extent, {

        padding: [80, 80, 80, 80],

        maxZoom: 19,

        duration: 800

    });

    popupContent.replaceChildren();

    foundFeatures.forEach(function(item) {

        renderIdentifyFeature(
            item.key,
            item.feature
        );

    });

    popupElement.style.display = "block";

    identifyOverlay.setPosition(
        ol.extent.getCenter(extent)
    );

}

// ==========================================
// BUTONI KERKO
// ==========================================

searchButton.addEventListener(
    "click",
    searchParcel
);

// Kerkimi me tastin Enter

searchInput.addEventListener(
    "keydown",
    function(event) {

        if (event.key === "Enter") {

            event.preventDefault();

            searchParcel();

        }

    }
);

// ==========================================
// PASTRIMI I REZULTATEVE
// ==========================================

document.getElementById("clear")
    .addEventListener("click", function() {

        searchRequest++;

        searchSource.clear();

        searchInput.value = "";

        searchStatus.textContent = "";

    });

console.log(
    "Funksioni i kerkimit WFS u inicializua."
);



// ==========================================
// MATJA E DISTANCES DHE SIPERFAQES
// Autor: Lisi Doli
// ==========================================

const measureSource = new ol.source.Vector();

const measureLayer = new ol.layer.Vector({

    source: measureSource,

    zIndex: 110,

    style: function(feature) {

        return new ol.style.Style({

            fill: new ol.style.Fill({
                color: "rgba(255, 215, 0, 0.35)"
            }),

            stroke: new ol.style.Stroke({
                color: "#dc2626",
                width: 3
            }),

            image: new ol.style.Circle({

                radius: 5,

                fill: new ol.style.Fill({
                    color: "#ffffff"
                }),

                stroke: new ol.style.Stroke({
                    color: "#dc2626",
                    width: 2
                })

            }),

            text: new ol.style.Text({

                text: feature.get("measurement") || "",

                font: "bold 13px Arial",

                fill: new ol.style.Fill({
                    color: "#ffffff"
                }),

                backgroundFill: new ol.style.Fill({
                    color: "#1e3a5f"
                }),

                padding: [6, 8, 6, 8],

                overflow: true

            })

        });

    }

});

map.addLayer(measureLayer);

// ==========================================
// VARIABLAT E MATJEVE
// ==========================================

let measureDraw = null;

let measureMode = null;

let measureGeometryListener = null;

let measureOverlays = [];

const distanceButton =
    document.getElementById("measure-distance");

const areaButton =
    document.getElementById("measure-area");

// ==========================================
// FORMATIMI I DISTANCES
// ==========================================

function formatMeasureDistance(geometry) {

    const geom = geometry.clone().transform(
        map.getView().getProjection(),
        "EPSG:9141"
    );

    const length = geom.getLength();

    if (length >= 1000) {

        return (length / 1000).toFixed(2) + " km";

    }

    return length.toFixed(2) + " m";

}

// ==========================================
// FORMATIMI I SIPERFAQES
// ==========================================

function formatMeasureArea(geometry) {

    const geom = geometry.clone().transform(
        map.getView().getProjection(),
        "EPSG:9141"
    );

    const area = geom.getArea();

    return area.toFixed(2) + " m²" +
        "\n" + (area / 10000).toFixed(2) + " ha";

}

// ==========================================
// DRITARJA E MATJES NE HARTE
// ==========================================

const measureTooltipElement =
    document.createElement("div");

measureTooltipElement.style.background =
    "#1e3a5f";

measureTooltipElement.style.color =
    "#ffffff";

measureTooltipElement.style.padding =
    "7px 12px";

measureTooltipElement.style.borderRadius =
    "5px";

measureTooltipElement.style.fontSize =
    "13px";

measureTooltipElement.style.fontWeight =
    "bold";

measureTooltipElement.style.whiteSpace =
    "pre-line";

measureTooltipElement.style.textAlign =
    "center";

measureTooltipElement.style.pointerEvents =
    "none";

const measureTooltip = new ol.Overlay({

    element: measureTooltipElement,

    offset: [0, -15],

    positioning: "bottom-center",

    stopEvent: false

});

map.addOverlay(measureTooltip);

// ==========================================
// NDERPRERJA E MATJES
// ==========================================

function stopMeasurement() {

    if (measureDraw) {

        map.removeInteraction(measureDraw);

        measureDraw = null;

    }

    if (measureGeometryListener) {

        ol.Observable.unByKey(
            measureGeometryListener
        );

        measureGeometryListener = null;

    }

    measureTooltip.setPosition(undefined);

    measureMode = null;

    distanceButton.style.backgroundColor = "";

    areaButton.style.backgroundColor = "";

    distanceButton.setAttribute(
        "aria-pressed", "false"
    );

    areaButton.setAttribute(
        "aria-pressed", "false"
    );

    map.getTargetElement().style.cursor = "";

}

// ==========================================
// AKTIVIZIMI I MATJES
// ==========================================

function startMeasurement(type) {

    const previousMode = measureMode;

    stopMeasurement();

    if (previousMode === type) {

        return;

    }

    setIdentifyMode(false);

    closeIdentifyPopup();

    measureMode = type;

    map.getTargetElement().style.cursor =
        "crosshair";

    const activeButton =
        type === "LineString"
        ? distanceButton
        : areaButton;

    activeButton.style.backgroundColor =
        "#2563eb";

    activeButton.setAttribute(
        "aria-pressed", "true"
    );

    measureDraw = new ol.interaction.Draw({

        source: measureSource,

        type: type,

        stopClick: true,

        style: new ol.style.Style({

            fill: new ol.style.Fill({

                color: "rgba(255, 215, 0, 0.30)"

            }),

            stroke: new ol.style.Stroke({

                color: "#dc2626",

                width: 3,

                lineDash: [8, 5]

            }),

            image: new ol.style.Circle({

                radius: 5,

                fill: new ol.style.Fill({

                    color: "#ffffff"

                }),

                stroke: new ol.style.Stroke({

                    color: "#dc2626",

                    width: 2

                })

            })

        })

    });

    map.addInteraction(measureDraw);

    // ======================================
    // FILLIMI I VIZATIMIT
    // ======================================

    measureDraw.on("drawstart", function(event) {

        const geometry =
            event.feature.getGeometry();

        measureGeometryListener =
            geometry.on("change", function(e) {

                const geom = e.target;

                let output;

                let position;

                if (type === "Polygon") {

                    output =
                        formatMeasureArea(geom);

                    position =
                        geom.getInteriorPoint()
                            .getCoordinates();

                } else {

                    output =
                        formatMeasureDistance(geom);

                    position =
                        geom.getLastCoordinate();

                }

                measureTooltipElement.textContent =
                    output;

                measureTooltip.setPosition(
                    position
                );

            });

    });

    // ======================================
    // PERFUNDIMI I VIZATIMIT
    // ======================================

    measureDraw.on("drawend", function(event) {

        const geometry =
            event.feature.getGeometry();

        const output =
            type === "Polygon"
            ? formatMeasureArea(geometry)
            : formatMeasureDistance(geometry);

        event.feature.set(
            "measurement",
            output
        );

        measureTooltip.setPosition(undefined);

        if (measureGeometryListener) {

            ol.Observable.unByKey(
                measureGeometryListener
            );

            measureGeometryListener = null;

        }

    });

}

// ==========================================
// BUTONI DISTANCA
// ==========================================

distanceButton.addEventListener(
    "click",
    function() {

        startMeasurement("LineString");

    }
);

// ==========================================
// BUTONI SIPERFAQJA
// ==========================================

areaButton.addEventListener(
    "click",
    function() {

        startMeasurement("Polygon");

    }
);

// ==========================================
// NDERPRERJA KUR AKTIVIZOHET IDENTIFIKIMI
// ==========================================

document.getElementById("identify")
    .addEventListener("click", function() {

        if (measureMode) {

            stopMeasurement();

            if (identifyActive) {

                map.getTargetElement().style.cursor =
                    "crosshair";

            }

        }

    });

// ==========================================
// NDERPRERJA KUR KERKOHET PARCELA
// ==========================================

document.getElementById("search-button")
    .addEventListener("click", stopMeasurement, true);

document.getElementById("search-input")
    .addEventListener("keydown", function(event) {

        if (event.key === "Enter") {

            stopMeasurement();

        }

    }, true);

// ==========================================
// NDERPRERJA ME ESCAPE
// ==========================================

document.addEventListener(
    "keydown",
    function(event) {

        if (event.key === "Escape") {

            stopMeasurement();

        }

    }
);

// ==========================================
// PAMJA FILLESTARE
// ==========================================

document.getElementById("home")
    .addEventListener("click", function() {

        stopMeasurement();

    });

// ==========================================
// PASTRIMI I MATJEVE
// ==========================================

document.getElementById("clear")
    .addEventListener("click", function() {

        stopMeasurement();

        measureSource.clear();

        measureOverlays.forEach(function(overlay) {

            map.removeOverlay(overlay);

        });

        measureOverlays = [];

    });

console.log(
    "Funksionet e matjeve u inicializuan."
);


// ==========================================
// KRAHASIMI PARA DHE PAS KOMASACIONIT
// Autor: Lisi Doli
// ==========================================

let compareActive = false;

let previousLayerVisibility = {};

const compareButton =
    document.getElementById("compare");

const beforeLayer = layers["parcelat_para"];

const afterLayer = layers["parcelat_pas"];

// ==========================================
// PANELI I KRAHASIMIT
// ==========================================

const comparePanel = document.createElement("div");

Object.assign(comparePanel.style, {

    position: "absolute",
    top: "15px",
    left: "50%",
    transform: "translateX(-50%)",
    width: "min(420px, 80%)",
    background: "#1e3a5f",
    color: "#ffffff",
    padding: "14px",
    borderRadius: "8px",
    boxShadow: "0 3px 12px rgba(0,0,0,0.30)",
    zIndex: "1000",
    display: "none",
    fontFamily: "Arial"

});

const compareTitle = document.createElement("div");

compareTitle.textContent =
    "KRAHASIMI I KOMASACIONIT";

compareTitle.style.textAlign = "center";
compareTitle.style.fontWeight = "bold";
compareTitle.style.marginBottom = "12px";
compareTitle.style.fontSize = "14px";

const compareLabels = document.createElement("div");

compareLabels.style.display = "flex";
compareLabels.style.justifyContent = "space-between";
compareLabels.style.fontSize = "12px";
compareLabels.style.gap = "10px";

const beforeLabel = document.createElement("span");

beforeLabel.textContent = "Para komasacionit";

const afterLabel = document.createElement("span");

afterLabel.textContent = "Pas komasacionit";

compareLabels.appendChild(beforeLabel);
compareLabels.appendChild(afterLabel);

// ==========================================
// RRESHQITESI
// ==========================================

const compareSlider = document.createElement("input");

compareSlider.type = "range";
compareSlider.min = "0";
compareSlider.max = "100";
compareSlider.value = "50";

compareSlider.setAttribute(
    "aria-label",
    "Krahasimi para dhe pas komasacionit"
);

compareSlider.style.width = "100%";
compareSlider.style.margin = "12px 0 4px";
compareSlider.style.cursor = "ew-resize";
compareSlider.style.accentColor = "#facc15";

comparePanel.appendChild(compareTitle);
comparePanel.appendChild(compareLabels);
comparePanel.appendChild(compareSlider);

// ==========================================
// VIJA NDARESE NE HARTE
// ==========================================

const compareLine = document.createElement("div");

Object.assign(compareLine.style, {

    position: "absolute",
    top: "0",
    bottom: "0",
    left: "50%",
    width: "3px",
    background: "#ffffff",
    boxShadow: "0 0 5px #000000",
    zIndex: "900",
    pointerEvents: "none",
    display: "none"

});

const compareHandle = document.createElement("div");

compareHandle.textContent = "↔";

Object.assign(compareHandle.style, {

    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    width: "38px",
    height: "38px",
    lineHeight: "34px",
    textAlign: "center",
    background: "#1e3a5f",
    color: "#ffffff",
    border: "2px solid #ffffff",
    borderRadius: "50%",
    fontSize: "23px",
    fontWeight: "bold",
    boxSizing: "border-box"

});

compareLine.appendChild(compareHandle);

const compareMapContainer =
    document.getElementById("map-container");

compareMapContainer.style.position = "relative";

compareMapContainer.appendChild(comparePanel);
compareMapContainer.appendChild(compareLine);

// ==========================================
// PRERJA E SHTRESES PARA KOMASACIONIT
// ==========================================

beforeLayer.on("prerender", function(event) {

    if (!compareActive) {
        return;
    }

    const ctx = event.context;

    const size = map.getSize();

    const width =
        size[0] * Number(compareSlider.value) / 100;

    const points = [

        ol.render.getRenderPixel(event, [0, 0]),

        ol.render.getRenderPixel(event, [width, 0]),

        ol.render.getRenderPixel(
            event, [width, size[1]]
        ),

        ol.render.getRenderPixel(
            event, [0, size[1]]
        )

    ];

    ctx.save();

    ctx.beginPath();

    ctx.moveTo(points[0][0], points[0][1]);

    points.slice(1).forEach(function(point) {

        ctx.lineTo(point[0], point[1]);

    });

    ctx.closePath();

    ctx.clip();

});

beforeLayer.on("postrender", function(event) {

    if (compareActive) {

        event.context.restore();

    }

});

// ==========================================
// PRERJA E SHTRESES PAS KOMASACIONIT
// ==========================================

afterLayer.on("prerender", function(event) {

    if (!compareActive) {
        return;
    }

    const ctx = event.context;

    const size = map.getSize();

    const width =
        size[0] * Number(compareSlider.value) / 100;

    const points = [

        ol.render.getRenderPixel(event, [width, 0]),

        ol.render.getRenderPixel(
            event, [size[0], 0]
        ),

        ol.render.getRenderPixel(
            event, [size[0], size[1]]
        ),

        ol.render.getRenderPixel(
            event, [width, size[1]]
        )

    ];

    ctx.save();

    ctx.beginPath();

    ctx.moveTo(points[0][0], points[0][1]);

    points.slice(1).forEach(function(point) {

        ctx.lineTo(point[0], point[1]);

    });

    ctx.closePath();

    ctx.clip();

});

afterLayer.on("postrender", function(event) {

    if (compareActive) {

        event.context.restore();

    }

});

// ==========================================
// LEVIZJA E RRESHQITESIT
// ==========================================

compareSlider.addEventListener("input", function() {

    compareLine.style.left = this.value + "%";

    map.render();

});

// ==========================================
// AKTIVIZIMI I KRAHASIMIT
// ==========================================

function startComparison() {

    stopMeasurement();

    setIdentifyMode(false);

    closeIdentifyPopup();

    searchRequest++;

    searchSource.clear();

    searchStatus.textContent = "";

    previousLayerVisibility = {};

    Object.keys(layers).forEach(function(key) {

        previousLayerVisibility[key] =
            layers[key].getVisible();

    });

    compareActive = true;

    compareSlider.value = "50";

    compareLine.style.left = "50%";

    comparePanel.style.display = "block";

    compareLine.style.display = "block";

    compareButton.style.backgroundColor =
        "#2563eb";

    compareButton.setAttribute(
        "aria-pressed", "true"
    );

    // Aktivizohen vetem parcelat para dhe pas

    Object.keys(layers).forEach(function(key) {

        const visible =
            key === "parcelat_para" ||
            key === "parcelat_pas";

        layers[key].setVisible(visible);

    });

    document.querySelectorAll("[data-layer]")
        .forEach(function(checkbox) {

            const key = checkbox.dataset.layer;

            checkbox.checked =
                key === "parcelat_para" ||
                key === "parcelat_pas";

            checkbox.disabled = true;

        });

    updateLegend();

    map.render();

}

// ==========================================
// CAKTIVIZIMI I KRAHASIMIT
// ==========================================

function stopComparison() {

    if (!compareActive) {
        return;
    }

    compareActive = false;

    comparePanel.style.display = "none";

    compareLine.style.display = "none";

    compareButton.style.backgroundColor = "";

    compareButton.setAttribute(
        "aria-pressed", "false"
    );

    // Rikthimi i shtresave te meparshme

    Object.keys(layers).forEach(function(key) {

        layers[key].setVisible(
            Boolean(previousLayerVisibility[key])
        );

    });

    document.querySelectorAll("[data-layer]")
        .forEach(function(checkbox) {

            checkbox.disabled = false;

            checkbox.checked = Boolean(
                previousLayerVisibility[
                    checkbox.dataset.layer
                ]
            );

        });

    updateLegend();

    map.render();

}

// ==========================================
// BUTONI KRAHASIMI
// ==========================================

compareButton.addEventListener("click", function() {

    if (compareActive) {

        stopComparison();

    } else {

        startComparison();

    }

});

// ==========================================
// NDERPRERJA NGA FUNKSIONET E TJERA
// ==========================================

[
    "identify",
    "measure-distance",
    "measure-area",
    "search-button",
    "home",
    "clear"

].forEach(function(id) {

    document.getElementById(id)
        .addEventListener(
            "click",
            stopComparison,
            true
        );

});

document.getElementById("search-input")
    .addEventListener("keydown", function(event) {

        if (event.key === "Enter") {

            stopComparison();

        }

    }, true);

// ==========================================
// MBYLLJA ME ESCAPE
// ==========================================

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {

        stopComparison();

    }

});

console.log(
    "Funksioni i krahasimit u inicializua."
);

// ==========================================
// KOORDINATAT NE KOSOVAREF01
// ==========================================

map.on("pointermove", function(event) {

    const koordinatat = ol.proj.transform(
        event.coordinate,
        map.getView().getProjection(),
        "EPSG:9141"
    );

    document.getElementById("coordinates").textContent =
        "KosovaRef01 | E: " +
        koordinatat[0].toFixed(2) +
        " m | N: " +
        koordinatat[1].toFixed(2) +
        " m";

});


// ==========================================
// STATISTIKAT E KOMASACIONIT
// Autor: Lisi Doli
// ==========================================

const statisticsButton =
    document.getElementById("statistics");

const statisticsPanel =
    document.createElement("div");

Object.assign(statisticsPanel.style, {

    position: "absolute",
    top: "15px",
    right: "15px",
    width: "360px",
    maxWidth: "90%",
    maxHeight: "85%",
    overflowY: "auto",
    background: "#ffffff",
    color: "#1e3a5f",
    borderRadius: "8px",
    boxShadow: "0 4px 18px rgba(0,0,0,0.35)",
    zIndex: "1100",
    display: "none",
    fontFamily: "Arial"

});

statisticsPanel.innerHTML = `

    <div style="
        background:#1e3a5f;
        color:white;
        padding:15px;
        font-weight:bold;
        display:flex;
        justify-content:space-between;
        align-items:center;
    ">

        STATISTIKAT E KOMASACIONIT

        <button id="statistics-close" style="
            background:transparent;
            color:white;
            border:none;
            font-size:22px;
            cursor:pointer;
        ">×</button>

    </div>

    <div id="statistics-content"
         style="padding:16px;">

        Duke ngarkuar statistikat...

    </div>

`;

document.getElementById("map-container")
    .appendChild(statisticsPanel);

const statisticsContent =
    document.getElementById("statistics-content");

let statisticsRequest = 0;

// ==========================================
// NUMERIMI I OBJEKTEVE NGA WFS
// ==========================================

async function getStatisticsCount(key) {

    const params = new URLSearchParams({

        service: "WFS",
        version: "2.0.0",
        request: "GetFeature",
        typeNames: "gjakova:" + layerNames[key],
        resultType: "hits"

    });

    const response = await fetch(

        WFS_URL + "?" + params.toString()

    );

    if (!response.ok) {

        throw new Error("Gabim WFS: " + key);

    }

    const xmlText = await response.text();

    const xml = new DOMParser()
        .parseFromString(xmlText, "text/xml");

    const count = xml.documentElement
        .getAttribute("numberMatched");

    if (count === null || !/^\d+$/.test(count)) {

        throw new Error(
            "Numri nuk u lexua: " + key
        );

    }

    return Number(count);

}

// ==========================================
// FORMATIMI I NUMRAVE
// ==========================================

function formatStatisticsNumber(value) {

    return value.toLocaleString("en-US");

}

// ==========================================
// KARTELAT STATISTIKORE
// ==========================================

function statisticsCard(title, value, color) {

    return `

        <div style="
            background:#f1f5f9;
            border-left:4px solid ${color};
            border-radius:6px;
            padding:12px;
        ">

            <div style="
                font-size:12px;
                color:#475569;
            ">

                ${title}

            </div>

            <div style="
                font-size:26px;
                font-weight:bold;
                margin-top:6px;
                color:${color};
            ">

                ${formatStatisticsNumber(value)}

            </div>

        </div>

    `;

}

// ==========================================
// GRAFIKU KRAHASUES
// ==========================================

function statisticsChart(title, before, after) {

    const maximum = Math.max(before, after, 1);

    const beforeWidth = before / maximum * 100;

    const afterWidth = after / maximum * 100;

    return `

        <div style="margin-top:22px;">

            <h4 style="margin:0 0 12px;">

                ${title}

            </h4>

            <div style="font-size:12px;">

                Para komasacionit:
                <b>${formatStatisticsNumber(before)}</b>

            </div>

            <div style="
                background:#e2e8f0;
                border-radius:4px;
                margin:6px 0 12px;
            ">

                <div style="
                    width:${beforeWidth}%;
                    height:18px;
                    background:#c58a48;
                    border-radius:4px;
                "></div>

            </div>

            <div style="font-size:12px;">

                Pas komasacionit:
                <b>${formatStatisticsNumber(after)}</b>

            </div>

            <div style="
                background:#e2e8f0;
                border-radius:4px;
                margin-top:6px;
            ">

                <div style="
                    width:${afterWidth}%;
                    height:18px;
                    background:#4285b4;
                    border-radius:4px;
                "></div>

            </div>

        </div>

    `;

}

// ==========================================
// NGARKIMI I STATISTIKAVE
// ==========================================

async function loadStatistics() {

    const requestId = ++statisticsRequest;

    statisticsContent.textContent =
        "Duke ngarkuar statistikat...";

    try {

        const [

            parcelsBefore,
            parcelsAfter,
            blocksBefore,
            blocksAfter

        ] = await Promise.all([

            getStatisticsCount("parcelat_para"),
            getStatisticsCount("parcelat_pas"),
            getStatisticsCount("blloku_para"),
            getStatisticsCount("blloku_pas")

        ]);

        if (requestId !== statisticsRequest) {
            return;
        }

        const difference =
            parcelsAfter - parcelsBefore;

        const percentage = parcelsBefore > 0
            ? (
                difference / parcelsBefore * 100
              ).toFixed(2) + "%"
            : "Nuk aplikohet";

        statisticsContent.innerHTML = `

            <div style="
                display:grid;
                grid-template-columns:1fr 1fr;
                gap:10px;
            ">

                ${statisticsCard(
                    "Parcelat para",
                    parcelsBefore,
                    "#c58a48"
                )}

                ${statisticsCard(
                    "Parcelat pas",
                    parcelsAfter,
                    "#4285b4"
                )}

                ${statisticsCard(
                    "Blloqet para",
                    blocksBefore,
                    "#c58a48"
                )}

                ${statisticsCard(
                    "Blloqet pas",
                    blocksAfter,
                    "#4285b4"
                )}

            </div>

            ${statisticsChart(
                "Krahasimi i parcelave",
                parcelsBefore,
                parcelsAfter
            )}

            ${statisticsChart(
                "Krahasimi i blloqeve",
                blocksBefore,
                blocksAfter
            )}

            <div style="
                margin-top:20px;
                background:#f1f5f9;
                padding:12px;
                border-radius:6px;
                font-size:13px;
                line-height:1.8;
            ">

                <b>Dallimi i numrit të parcelave</b>

                <br>

                Ndryshimi:
                <b>
                    ${difference > 0 ? "+" : ""}
                    ${formatStatisticsNumber(difference)}
                </b>

                <br>

                Ndryshimi në përqindje:
                <b>${percentage}</b>

            </div>

            <div style="
                margin-top:15px;
                font-size:11px;
                color:#64748b;
                line-height:1.6;
            ">

                Burimi: GeoServer – WFS<br>
                Sistemi koordinativ: KosovaRef01
                (EPSG:9141) për analizat metrike.<br>
                Statistikat përfshijnë të gjitha
                objektet e shtresave të publikuara.

            </div>

        `;

    } catch (error) {

        if (requestId !== statisticsRequest) {
            return;
        }

        statisticsContent.textContent =
            "Statistikat nuk u ngarkuan. Kontrolloni WFS.";

        console.error(error);

    }

}

// ==========================================
// MBYLLJA E PANELIT
// ==========================================

function closeStatistics() {

    statisticsRequest++;

    statisticsPanel.style.display = "none";

    statisticsButton.style.backgroundColor = "";

    statisticsButton.setAttribute(
        "aria-pressed", "false"
    );

}

// ==========================================
// AKTIVIZIMI I STATISTIKAVE
// ==========================================

statisticsButton.addEventListener(
    "click",
    function() {

        if (statisticsPanel.style.display === "block") {

            closeStatistics();

            return;

        }

        stopComparison();

        stopMeasurement();

        setIdentifyMode(false);

        closeIdentifyPopup();

        statisticsPanel.style.display = "block";

        statisticsButton.style.backgroundColor =
            "#2563eb";

        statisticsButton.setAttribute(
            "aria-pressed", "true"
        );

        loadStatistics();

    }
);

document.getElementById("statistics-close")
    .addEventListener("click", closeStatistics);

[
    "clear",
    "home",
    "compare",
    "identify",
    "measure-distance",
    "measure-area",
    "search-button"

].forEach(function(id) {

    document.getElementById(id)
        .addEventListener("click", closeStatistics);

});

document.getElementById("search-input")
    .addEventListener("keydown", function(event) {

        if (event.key === "Enter") {

            closeStatistics();

        }

    });

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape") {

        closeStatistics();

    }

});

console.log(
    "Funksioni i statistikave u inicializua."
);



// ==========================================
// ANALIZA E SIPERFAQEVE DHE EKSPORTIMI CSV
// Autor: Lisi Doli
// ==========================================

const areaStatisticsConfig = [

    {
        key: "parcelat_para",
        field: "Shape_Area",
        multiplier: 1
    },

    {
        key: "parcelat_pas",
        field: "Shape_Area",
        multiplier: 1
    },

    {
        key: "blloku_para",
        field: "SIP_HA_1",
        multiplier: 10000
    },

    {
        key: "blloku_pas",
        field: "sip_ha_1",
        multiplier: 10000
    }

];

// ==========================================
// MARRJA E SIPERFAQEVE NGA WFS
// ==========================================

async function getAreaStatistics(config) {

    const expectedCount =
        await getStatisticsCount(config.key);

    const values = [];

    const featureIds = new Set();

    const pageSize = 500;

    let startIndex = 0;

    let invalidCount = 0;

    while (startIndex < expectedCount) {

        const params = new URLSearchParams({

            service: "WFS",

            version: "2.0.0",

            request: "GetFeature",

            typeNames:
                "gjakova:" + layerNames[config.key],

            outputFormat: "application/json",

            propertyName: config.field,

            sortBy: "OBJECTID A",

            count: String(pageSize),

            startIndex: String(startIndex)

        });

        const response = await fetch(
            WFS_URL + "?" + params.toString()
        );

        if (!response.ok) {

            throw new Error(
                "Gabim WFS: " + config.key
            );

        }

        const data = await response.json();

        if (!Array.isArray(data.features) ||
            data.features.length === 0) {

            throw new Error(
                "Te dhena jo te plota: " + config.key
            );

        }

        data.features.forEach(function(feature) {

            if (feature.id != null) {

                if (featureIds.has(feature.id)) {

                    throw new Error(
                        "Objekt i perseritur: " + config.key
                    );

                }

                featureIds.add(feature.id);

            }

            const raw =
                feature.properties[config.field];

            const value = Number(raw);

            if (
                raw !== null &&
                raw !== undefined &&
                String(raw).trim() !== "" &&
                Number.isFinite(value) &&
                value >= 0
            ) {

                values.push(
                    value * config.multiplier
                );

            } else {

                invalidCount++;

            }

        });

        startIndex += data.features.length;

    }

    if (startIndex !== expectedCount) {

        throw new Error(
            "Numri i objekteve nuk perputhet."
        );

    }

    if (values.length === 0) {

        throw new Error(
            "Nuk ka siperfaqe te vlefshme."
        );

    }

    const total = values.reduce(
        function(sum, value) {
            return sum + value;
        },
        0
    );

    return {

        count: expectedCount,

        validCount: values.length,

        invalidCount: invalidCount,

        total: total,

        average: total / values.length,

        minimum: Math.min(...values),

        maximum: Math.max(...values)

    };

}

// ==========================================
// FORMATIMI ME DY SHIFRA DHJETORE
// ==========================================

function formatAreaValue(value) {

    return value.toLocaleString("en-US", {

        minimumFractionDigits: 2,

        maximumFractionDigits: 2

    });

}

// ==========================================
// EKSPORTIMI I STATISTIKAVE NE CSV
// ==========================================

function exportAreaStatistics(rows) {

    const csvRows = [

        ["Parametri", "Para", "Pas", "Njesia"],

        ...rows.map(function(row) {

            return [

                row[0],

                row[1].toFixed(2),

                row[2].toFixed(2),

                row[3]

            ];

        })

    ];

    const csvContent = "\uFEFF" +

        csvRows.map(function(row) {

            return row.map(function(value) {

                return '"' +
                    String(value).replace(/"/g, '""') +
                    '"';

            }).join(",");

        }).join("\r\n");

    const blob = new Blob(

        [csvContent],

        {
            type: "text/csv;charset=utf-8;"
        }

    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
        "Statistikat_Komasacioni_Gjakove.csv";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(function() {

        URL.revokeObjectURL(url);

    }, 1000);

}

// ==========================================
// PARAQITJA E ANALIZES SE SIPERFAQEVE
// ==========================================

async function loadAdvancedAreaStatistics(requestId) {

    const section = document.createElement("div");

    section.id = "advanced-area-statistics";

    section.style.marginTop = "22px";

    section.textContent =
        "Duke llogaritur siperfaqet...";

    statisticsContent.appendChild(section);

    try {

        const [

            parcelsBefore,

            parcelsAfter,

            blocksBefore,

            blocksAfter

        ] = await Promise.all(

            areaStatisticsConfig.map(
                getAreaStatistics
            )

        );

        if (requestId !== statisticsRequest) {

            return;

        }

        const rows = [

            [
                "Numri i parcelave",
                parcelsBefore.count,
                parcelsAfter.count,
                "nr."
            ],

            [
                "Siperfaqja totale e parcelave",
                parcelsBefore.total,
                parcelsAfter.total,
                "m²"
            ],

            [
                "Siperfaqja totale e parcelave",
                parcelsBefore.total / 10000,
                parcelsAfter.total / 10000,
                "ha"
            ],

            [
                "Siperfaqja mesatare",
                parcelsBefore.average,
                parcelsAfter.average,
                "m²"
            ],

            [
                "Siperfaqja minimale",
                parcelsBefore.minimum,
                parcelsAfter.minimum,
                "m²"
            ],

            [
                "Siperfaqja maksimale",
                parcelsBefore.maximum,
                parcelsAfter.maximum,
                "m²"
            ],

            [
                "Numri i blloqeve",
                blocksBefore.count,
                blocksAfter.count,
                "nr."
            ],

            [
                "Siperfaqja totale e blloqeve",
                blocksBefore.total,
                blocksAfter.total,
                "m²"
            ],

            [
                "Siperfaqja totale e blloqeve",
                blocksBefore.total / 10000,
                blocksAfter.total / 10000,
                "ha"
            ],

            [
                "Vlera te pavlefshme te parcelave",
                parcelsBefore.invalidCount,
                parcelsAfter.invalidCount,
                "nr."
            ],

            [
                "Vlera te pavlefshme te blloqeve",
                blocksBefore.invalidCount,
                blocksAfter.invalidCount,
                "nr."
            ]

        ];

        const difference =
            parcelsAfter.total - parcelsBefore.total;

        section.innerHTML = `

            <div style="
                background:#1e3a5f;
                color:white;
                padding:12px;
                border-radius:5px;
                font-weight:bold;
                font-size:14px;
                margin-bottom:12px;
            ">

                ANALIZA E SIPËRFAQEVE

            </div>

            <div style="overflow-x:auto;">

                <table style="
                    width:100%;
                    border-collapse:collapse;
                    font-size:11px;
                ">

                    <thead>

                        <tr style="
                            background:#1e3a5f;
                            color:white;
                        ">

                            <th style="padding:8px;">
                                Parametri
                            </th>

                            <th style="padding:8px;">
                                Para
                            </th>

                            <th style="padding:8px;">
                                Pas
                            </th>

                        </tr>

                    </thead>

                    <tbody>

                        ${rows.map(function(row, index) {

                            const beforeValue =
                                row[3] === "nr."
                                ? formatStatisticsNumber(row[1])
                                : formatAreaValue(row[1]);

                            const afterValue =
                                row[3] === "nr."
                                ? formatStatisticsNumber(row[2])
                                : formatAreaValue(row[2]);

                            return `

                                <tr style="
                                    background:${
                                        index % 2 === 0
                                        ? "#f1f5f9"
                                        : "#ffffff"
                                    };
                                ">

                                    <td style="padding:8px;">

                                        ${row[0]}

                                        (${row[3]})

                                    </td>

                                    <td style="
                                        padding:8px;
                                        text-align:right;
                                        color:#a66b2b;
                                        font-weight:bold;
                                    ">

                                        ${beforeValue}

                                    </td>

                                    <td style="
                                        padding:8px;
                                        text-align:right;
                                        color:#4285b4;
                                        font-weight:bold;
                                    ">

                                        ${afterValue}

                                    </td>

                                </tr>

                            `;

                        }).join("")}

                    </tbody>

                </table>

            </div>

            <div style="
                background:#f1f5f9;
                padding:12px;
                margin-top:15px;
                border-radius:6px;
                font-size:13px;
                line-height:1.8;
            ">

                <b>Diferenca e sipërfaqeve të parcelave</b>

                <br>

                ${formatAreaValue(difference)} m²

                <br>

                ${formatAreaValue(difference / 10000)} ha

            </div>

            <button id="export-area-csv" style="
                width:100%;
                margin-top:15px;
                padding:12px;
                background:#1e3a5f;
                color:white;
                border:none;
                border-radius:5px;
                cursor:pointer;
                font-weight:bold;
            ">

                Eksporto statistikat në CSV

            </button>

            <div style="
                font-size:11px;
                color:#64748b;
                line-height:1.6;
                margin-top:12px;
            ">

                Burimi: GeoServer – WFS.

                <br>

                Parcelat: Shape_Area (m²).

                <br>

                Blloqet: SIP_HA_1 / sip_ha_1 (ha).

                <br>

                Sipërfaqet e blloqeve bazohen në
                hektarët e rrumbullakuar.

                <br>

                Llogaritjet bazohen në atributet
                e shtresave, jo në matje të reja.

                <br>

                Diferencat nuk dëshmojnë ndryshim
                territorial pa verifikim të mbulimit.

            </div>

        `;

        document.getElementById("export-area-csv")
            .addEventListener("click", function() {

                exportAreaStatistics([

                    ...rows,

                    [
                        "Diferenca e parcelave (pas minus para)",
                        0,
                        difference,
                        "m²"
                    ]

                ]);

            });

    } catch (error) {

        if (requestId !== statisticsRequest) {

            return;

        }

        section.textContent =
            "Analiza e siperfaqeve nuk u ngarkua.";

        console.error(error);

    }

}

// ==========================================
// INTEGRIMI ME PANELIN EKZISTUES
// ==========================================

const originalLoadStatistics = loadStatistics;

loadStatistics = async function() {

    const request = originalLoadStatistics();

    const requestId = statisticsRequest;

    await request;

    if (
        requestId !== statisticsRequest ||
        statisticsPanel.style.display !== "block"
    ) {

        return;

    }

    if (!statisticsContent.querySelector("h4")) {

        return;

    }

    await loadAdvancedAreaStatistics(requestId);

};

console.log(
    "Analiza e avancuar e siperfaqeve u inicializua."
);


// ==========================================
// ANALIZA HAPESINORE INTERAKTIVE
// Autor: Lisi Doli
// ==========================================

const spatialButton =
    document.getElementById("spatial-analysis");

let spatialDraw = null;

let spatialActive = false;

let spatialRequest = 0;

const spatialSource = new ol.source.Vector();

const spatialLayer = new ol.layer.Vector({

    source: spatialSource,

    zIndex: 120,

    style: new ol.style.Style({

        fill: new ol.style.Fill({
            color: "rgba(56,189,248,0.20)"
        }),

        stroke: new ol.style.Stroke({
            color: "#0284c7",
            width: 3,
            lineDash: [8, 5]
        }),

        image: new ol.style.Circle({

            radius: 5,

            fill: new ol.style.Fill({
                color: "#ffffff"
            }),

            stroke: new ol.style.Stroke({
                color: "#0284c7",
                width: 2
            })

        })

    })

});

map.addLayer(spatialLayer);

// ==========================================
// PANELI I ANALIZES
// ==========================================

const spatialPanel =
    document.createElement("div");

Object.assign(spatialPanel.style, {

    position: "absolute",
    top: "15px",
    right: "15px",
    width: "420px",
    maxWidth: "90%",
    maxHeight: "85%",
    overflowY: "auto",
    background: "#ffffff",
    color: "#1e3a5f",
    borderRadius: "8px",
    boxShadow: "0 4px 18px rgba(0,0,0,0.35)",
    zIndex: "1150",
    display: "none",
    fontFamily: "Arial"

});

spatialPanel.innerHTML = `

    <div style="
        background:#1e3a5f;
        color:white;
        padding:15px;
        font-weight:bold;
        display:flex;
        justify-content:space-between;
        align-items:center;
    ">

        ANALIZA HAPËSINORE

        <button id="spatial-close" style="
            background:transparent;
            color:white;
            border:none;
            font-size:22px;
            cursor:pointer;
        ">×</button>

    </div>

    <div id="spatial-content"
         style="padding:16px;">

    </div>

`;

document.getElementById("map-container")
    .appendChild(spatialPanel);

const spatialContent =
    document.getElementById("spatial-content");

// ==========================================
// MARRJA E PARCELAVE KANDIDATE NGA WFS
// ==========================================

async function getSpatialParcels(key, bbox) {

    const features = [];

    const ids = new Set();

    const pageSize = 500;

    let startIndex = 0;

    const baseParams = {

        service: "WFS",
        version: "2.0.0",
        request: "GetFeature",

        typeNames:
            "gjakova:" + layerNames[key],

        srsName: "EPSG:4326",

        bbox: bbox.join(",") + ",CRS:84"

    };

    const hitsParams = new URLSearchParams({

        ...baseParams,

        resultType: "hits"

    });

    const hitsResponse = await fetch(
        WFS_URL + "?" + hitsParams.toString()
    );

    if (!hitsResponse.ok) {
        throw new Error("Gabim ne numerim WFS");
    }

    const xml = new DOMParser().parseFromString(
        await hitsResponse.text(),
        "text/xml"
    );

    const matched = xml.documentElement
        .getAttribute("numberMatched");

    if (matched === null || !/^\d+$/.test(matched)) {
        throw new Error("Numerim i pavlefshem WFS");
    }

    const expected = Number(matched);

    while (startIndex < expected) {

        const params = new URLSearchParams({

            ...baseParams,

            outputFormat: "application/json",

            sortBy: "OBJECTID A",

            count: String(pageSize),

            startIndex: String(startIndex)

        });

        const response = await fetch(
            WFS_URL + "?" + params.toString()
        );

        if (!response.ok) {

            throw new Error("Gabim WFS: " + key);

        }

        const data = await response.json();

        if (!Array.isArray(data.features) ||
            data.features.length === 0) {

            throw new Error(
                "Te dhena jo te plota: " + key
            );

        }

        data.features.forEach(function(feature) {

            if (feature.id != null) {

                if (ids.has(feature.id)) {

                    throw new Error(
                        "Objekt i perseritur: " + key
                    );

                }

                ids.add(feature.id);

            }

            features.push(feature);

        });

        startIndex += data.features.length;

    }

    if (features.length !== expected) {

        throw new Error("Numer jo i plote i objekteve");

    }

    return features;

}

// ==========================================
// LLOGARITJA E SIPERFAQES NE KOSOVAREF01
// ==========================================

function spatialArea9141(feature) {

    const geometry = new ol.format.GeoJSON()
        .readGeometry(feature.geometry, {

            dataProjection: "EPSG:4326",

            featureProjection: "EPSG:9141"

        });

    return geometry.getArea();

}

// ==========================================
// PRERJA GJEOMETRIKE E PARCELAVE
// ==========================================

function calculateSpatialResults(
    parcels,
    selectedPolygon
) {

    let count = 0;

    let totalArea = 0;

    let invalidCount = 0;

    const areas = [];

    const clippedFeatures = [];

    parcels.forEach(function(parcel) {

        try {

            if (
                !parcel.geometry ||
                !["Polygon", "MultiPolygon"]
                    .includes(parcel.geometry.type)
            ) {

                invalidCount++;

                return;

            }

            if (!turf.booleanValid(parcel)) {

                invalidCount++;

                return;

            }

            const intersection = turf.intersect(

                turf.featureCollection([

                    selectedPolygon,

                    parcel

                ])

            );

            if (!intersection) {

                return;

            }

            const area =
                spatialArea9141(intersection);

            if (!Number.isFinite(area)) {

                invalidCount++;

                return;

            }

            if (area > 0) {

                count++;

                totalArea += area;

                areas.push(area);

                clippedFeatures.push(intersection);

            }

        } catch (error) {

            invalidCount++;

            console.warn(error);

        }

    });

    let coverageArea = 0;

    if (clippedFeatures.length === 1) {

        coverageArea =
            spatialArea9141(clippedFeatures[0]);

    } else if (clippedFeatures.length > 1) {

        const merged = turf.union(
            turf.featureCollection(clippedFeatures)
        );

        if (!merged) {
            throw new Error("Bashkimi gjeometrik deshtoi");
        }

        coverageArea = spatialArea9141(merged);

    }

    return {

        count: count,

        totalArea: totalArea,

        coverageArea: coverageArea,

        average:
            count > 0 ? totalArea / count : 0,

        minimum:
            areas.length > 0
            ? Math.min(...areas) : 0,

        maximum:
            areas.length > 0
            ? Math.max(...areas) : 0,

        invalidCount: invalidCount

    };

}

// ==========================================
// PARAQITJA E REZULTATEVE
// ==========================================

async function runSpatialAnalysis(feature) {

    const requestId = ++spatialRequest;

    spatialPanel.style.display = "block";

    spatialContent.textContent =
        "Duke analizuar territorin...";

    try {

        const selectedPolygon =
            new ol.format.GeoJSON()
                .writeFeatureObject(feature, {

                    featureProjection:
                        map.getView().getProjection(),

                    dataProjection: "EPSG:4326"

                });

        if (!turf.booleanValid(selectedPolygon)) {

            throw new Error(
                "Poligoni i vizatuar nuk eshte i vlefshem"
            );

        }

        const selectedArea =
            spatialArea9141(selectedPolygon);

        if (!Number.isFinite(selectedArea) ||
            selectedArea <= 0) {

            throw new Error(
                "Siperfaqe e pavlefshme"
            );

        }

        const bbox = turf.bbox(selectedPolygon);

        const [

            parcelsBefore,

            parcelsAfter

        ] = await Promise.all([

            getSpatialParcels(
                "parcelat_para", bbox
            ),

            getSpatialParcels(
                "parcelat_pas", bbox
            )

        ]);

        if (requestId !== spatialRequest) {

            return;

        }

        const before = calculateSpatialResults(

            parcelsBefore,

            selectedPolygon

        );

        const after = calculateSpatialResults(

            parcelsAfter,

            selectedPolygon

        );

        const rows = [

            [
                "Numri i parcelave",
                before.count,
                after.count,
                "nr."
            ],

            [
                "Shuma e pjeseve te parcelave",
                before.totalArea,
                after.totalArea,
                "m²"
            ],

            [
                "Shuma e pjeseve te parcelave",
                before.totalArea / 10000,
                after.totalArea / 10000,
                "ha"
            ],

            [
                "Siperfaqja mesatare e pjeseve",
                before.average,
                after.average,
                "m²"
            ],

            [
                "Siperfaqja minimale",
                before.minimum,
                after.minimum,
                "m²"
            ],

            [
                "Siperfaqja maksimale",
                before.maximum,
                after.maximum,
                "m²"
            ],

            [
                "Mbulimi unik",
                before.coverageArea,
                after.coverageArea,
                "m²"
            ],

            [
                "Mbulimi i territorit",
                before.coverageArea /
                    selectedArea * 100,
                after.coverageArea /
                    selectedArea * 100,
                "%"
            ],

            [
                "Objekte te perjashtuara",
                before.invalidCount,
                after.invalidCount,
                "nr."
            ]

        ];

        spatialContent.innerHTML = `

            <div style="
                background:#f1f5f9;
                padding:15px;
                border-radius:6px;
                margin-bottom:15px;
            ">

                <div style="font-size:13px;">

                    Sipërfaqja e territorit
                    të përzgjedhur

                </div>

                <div style="
                    font-size:23px;
                    font-weight:bold;
                    margin-top:8px;
                ">

                    ${formatAreaValue(selectedArea)} m²

                </div>

                <div style="font-size:16px;">

                    ${formatAreaValue(
                        selectedArea / 10000
                    )} ha

                </div>

            </div>

            ${statisticsChart(

                "Parcelat brenda territorit",

                before.count,

                after.count

            )}

            <div style="
                overflow-x:auto;
                margin-top:20px;
            ">

                <table style="
                    width:100%;
                    border-collapse:collapse;
                    font-size:11px;
                ">

                    <thead>

                        <tr style="
                            background:#1e3a5f;
                            color:white;
                        ">

                            <th style="padding:9px;">
                                Parametri
                            </th>

                            <th style="padding:9px;">
                                Para
                            </th>

                            <th style="padding:9px;">
                                Pas
                            </th>

                        </tr>

                    </thead>

                    <tbody>

                        ${rows.map(function(row, index) {

                            const a = row[3] === "nr."
                                ? formatStatisticsNumber(row[1])
                                : formatAreaValue(row[1]);

                            const b = row[3] === "nr."
                                ? formatStatisticsNumber(row[2])
                                : formatAreaValue(row[2]);

                            return `

                                <tr style="
                                    background:${
                                        index % 2 === 0
                                        ? "#f1f5f9"
                                        : "#ffffff"
                                    };
                                ">

                                    <td style="padding:8px;">

                                        ${row[0]} (${row[3]})

                                    </td>

                                    <td style="
                                        padding:8px;
                                        text-align:right;
                                        color:#a66b2b;
                                        font-weight:bold;
                                    ">

                                        ${a}

                                    </td>

                                    <td style="
                                        padding:8px;
                                        text-align:right;
                                        color:#4285b4;
                                        font-weight:bold;
                                    ">

                                        ${b}

                                    </td>

                                </tr>

                            `;

                        }).join("")}

                    </tbody>

                </table>

            </div>

            <button id="spatial-export" style="
                width:100%;
                padding:12px;
                margin-top:15px;
                background:#1e3a5f;
                color:white;
                border:none;
                border-radius:5px;
                cursor:pointer;
            ">

                Eksporto analizën në CSV

            </button>

            <button id="spatial-new" style="
                width:100%;
                padding:12px;
                margin-top:8px;
                background:#2563eb;
                color:white;
                border:none;
                border-radius:5px;
                cursor:pointer;
            ">

                Analizë e re

            </button>

            <div style="
                font-size:11px;
                color:#64748b;
                margin-top:15px;
                line-height:1.6;
            ">

                Burimi: GeoServer – WFS.<br>

                Metoda: Intersection – Turf.js.<br>

                Sistemi: KosovaRef01 (EPSG:9141).<br>

                Numërohen parcelat me prerje
                me sipërfaqe pozitive.<br>

                Mbulimi unik nuk numëron dy herë
                sipërfaqet e mbivendosura.<br>

                Objektet e pavlefshme përjashtohen.
                Rezultatet janë orientuese.

            </div>

        `;

        document.getElementById("spatial-export")
            .addEventListener("click", function() {

                const csvRows = [

                    ["Parametri", "Para", "Pas", "Njesia"],

                    [
                        "Territori i perzgjedhur",
                        selectedArea.toFixed(2),
                        selectedArea.toFixed(2),
                        "m²"
                    ],

                    ...rows.map(function(row) {

                        return [

                            row[0],

                            row[1].toFixed(2),

                            row[2].toFixed(2),

                            row[3]

                        ];

                    })

                ];

                const csv = "\uFEFF" +

                    csvRows.map(function(row) {

                        return row.map(function(value) {

                            return '"' +
                                String(value)
                                    .replace(/"/g, '""') +
                                '"';

                        }).join(",");

                    }).join("\r\n");

                const blob = new Blob([csv], {

                    type: "text/csv;charset=utf-8;"

                });

                const url = URL.createObjectURL(blob);

                const link =
                    document.createElement("a");

                link.href = url;

                link.download =
                    "Analiza_Hapesinore_Gjakove.csv";

                document.body.appendChild(link);

                link.click();

                link.remove();

                setTimeout(function() {

                    URL.revokeObjectURL(url);

                }, 1000);

            });

        document.getElementById("spatial-new")
            .addEventListener(
                "click",
                startSpatialAnalysis
            );

    } catch (error) {

        if (requestId !== spatialRequest) {

            return;

        }

        spatialContent.textContent =
            "Analiza nuk u realizua. " +
            "Provoni nje territor tjeter.";

        console.error(error);

    }

}

// ==========================================
// MBYLLJA E ANALIZES
// ==========================================

function stopSpatialAnalysis() {

    spatialRequest++;

    if (spatialDraw) {

        map.removeInteraction(spatialDraw);

        spatialDraw = null;

    }

    spatialActive = false;

    spatialSource.clear();

    spatialPanel.style.display = "none";

    spatialButton.style.backgroundColor = "";

    spatialButton.setAttribute(
        "aria-pressed", "false"
    );

    map.getTargetElement().style.cursor = "";

}

// ==========================================
// AKTIVIZIMI I ANALIZES
// ==========================================

function startSpatialAnalysis() {

    stopSpatialAnalysis();

    stopMeasurement();

    stopComparison();

    closeStatistics();

    setIdentifyMode(false);

    closeIdentifyPopup();

    searchRequest++;

    searchSource.clear();

    searchStatus.textContent = "";

    spatialActive = true;

    spatialButton.style.backgroundColor =
        "#2563eb";

    spatialButton.setAttribute(
        "aria-pressed", "true"
    );

    map.getTargetElement().style.cursor =
        "crosshair";

    spatialPanel.style.display = "block";

    spatialContent.innerHTML = `

        <b>Përzgjidhni territorin në hartë.</b>

        <p style="
            font-size:13px;
            line-height:1.7;
        ">

            Klikoni disa pika për të vizatuar
            një poligon.

            <br><br>

            Klikoni dy herë për ta përfunduar
            përzgjedhjen.

            <br><br>

            Analiza përfshin parcelat para
            dhe pas komasacionit.

        </p>

    `;

    spatialDraw = new ol.interaction.Draw({

        source: spatialSource,

        type: "Polygon",

        stopClick: true

    });

    map.addInteraction(spatialDraw);

    spatialDraw.on("drawend", function(event) {

        const completedDraw = spatialDraw;

        spatialDraw = null;

        map.removeInteraction(completedDraw);

        map.getTargetElement().style.cursor = "";

        runSpatialAnalysis(event.feature);

    });

}

// ==========================================
// BUTONAT DHE KONTROLLI
// ==========================================

spatialButton.addEventListener(
    "click",
    function() {

        if (spatialActive) {

            stopSpatialAnalysis();

        } else {

            startSpatialAnalysis();

        }

    }
);

document.getElementById("spatial-close")
    .addEventListener(
        "click",
        stopSpatialAnalysis
    );

[
    "home",
    "clear",
    "identify",
    "measure-distance",
    "measure-area",
    "compare",
    "statistics",
    "search-button"

].forEach(function(id) {

    document.getElementById(id)
        .addEventListener("click", function() {

            if (spatialActive) {

                stopSpatialAnalysis();

            }

        }, true);

});

document.getElementById("search-input")
    .addEventListener("keydown", function(event) {

        if (event.key === "Enter" &&
            spatialActive) {

            stopSpatialAnalysis();

        }

    }, true);

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape" &&
        spatialActive) {

        stopSpatialAnalysis();

    }

});

console.log(
    "Analiza hapesinore u inicializua."
);

// ==========================================
// PRINTIMI PROFESIONAL I HARTES
// Autor: Lisi Doli
// ==========================================

const professionalPrintButton =
    document.getElementById("print");

professionalPrintButton.addEventListener(
    "click",
    async function(event) {

        event.preventDefault();

        event.stopImmediatePropagation();

        const printTitle = prompt(

            "Shkruani titullin e hartes:",

            "GJEOPORTALI I GJAKOVËS"

        );

        if (printTitle === null) {

            return;

        }

        const printWindow = window.open(

            "",

            "_blank"

        );

        if (!printWindow) {

            alert(
                "Lejoni hapjen e dritareve pop-up."
            );

            return;

        }

        printWindow.document.write(`
            <!DOCTYPE html>
            <html lang="sq">
            <head>
                <meta charset="UTF-8">
                <title>Printimi i hartes</title>
            </head>
            <body>
                Duke pergatitur harten...
            </body>
            </html>
        `);

        printWindow.document.close();

        try {

            closeIdentifyPopup();

            map.renderSync();

            const mapSize = map.getSize();

            const printCanvas =
                document.createElement("canvas");

            printCanvas.width = mapSize[0];

            printCanvas.height = mapSize[1];

            const context =
                printCanvas.getContext("2d");

            context.fillStyle = "#ffffff";

            context.fillRect(
                0, 0,
                printCanvas.width,
                printCanvas.height
            );

            // Bashkimi i shtresave te hartes

            map.getViewport()
                .querySelectorAll(
                    ".ol-layer canvas"
                )
                .forEach(function(canvas) {

                    if (canvas.width === 0) {

                        return;

                    }

                    const parent =
                        canvas.parentNode;

                    const opacity =
                        parent.style.opacity ||
                        canvas.style.opacity;

                    context.globalAlpha =
                        opacity === ""
                        ? 1
                        : Number(opacity);

                    const transform =
                        getComputedStyle(canvas)
                            .transform;

                    if (transform !== "none") {

                        const matrix =
                            new DOMMatrix(transform);

                        context.setTransform(

                            matrix.a,
                            matrix.b,
                            matrix.c,
                            matrix.d,
                            matrix.e,
                            matrix.f

                        );

                    } else {

                        context.setTransform(

                            parseFloat(canvas.style.width)
                                / canvas.width || 1,

                            0,

                            0,

                            parseFloat(canvas.style.height)
                                / canvas.height || 1,

                            0,

                            0

                        );

                    }

                    context.drawImage(
                        canvas, 0, 0
                    );

                });

            context.globalAlpha = 1;

            context.setTransform(
                1, 0, 0, 1, 0, 0
            );

            const mapImage =
                printCanvas.toDataURL("image/png");

            // Legjenda e shtresave aktive

            const activeLegend = [];

            const activeCheckboxes =
                document.querySelectorAll(
                    "[data-layer]:checked"
                );

            activeCheckboxes.forEach(
                function(checkbox) {

                    const key =
                        checkbox.dataset.layer;

                    const label =
                        checkbox.parentElement
                            .textContent.trim();

                    const params =
                        new URLSearchParams({

                            service: "WMS",

                            version: "1.1.1",

                            request: "GetLegendGraphic",

                            format: "image/png",

                            layer:
                                "gjakova:" +
                                layerNames[key],

                            width: "20",

                            height: "20"

                        });

                    activeLegend.push({

                        label: label,

                        url: new URL(

                            WMS_URL + "?" +
                            params.toString(),

                            window.location.href

                        ).href

                    });

                }
            );

            // Shkalla grafike

            const view = map.getView();

            const resolution =
                view.getResolution();

            const metersPerPixel =
                ol.proj.getPointResolution(

                    view.getProjection(),

                    resolution,

                    view.getCenter(),

                    "m"

                );

            const targetDistance =
                metersPerPixel *
                mapSize[0] * 0.20;

            const magnitude = Math.pow(

                10,

                Math.floor(
                    Math.log10(targetDistance)
                )

            );

            const scaleDistance =

                [5, 2, 1].map(
                    n => n * magnitude
                ).find(
                    n => n <= targetDistance
                ) || magnitude;

            const scalePercent =

                scaleDistance /
                metersPerPixel /
                mapSize[0] * 100;

            const scaleLabel =

                scaleDistance >= 1000

                ? (scaleDistance / 1000) + " km"

                : scaleDistance + " m";

            const rotation =
                view.getRotation();

            const northRotation =
                rotation * 180 / Math.PI;

            const printDate =
                new Date().toLocaleDateString(
                    "sq-AL"
                );

            // Burimi i hartes baze

            const baseSource =
                osm.getVisible()

                ? "© OpenStreetMap contributors"

                : "Esri World Imagery";

            const attributionElements =
                map.getViewport().querySelectorAll(
                    ".ol-attribution li"
                );

            const attributionText =
                Array.from(attributionElements)
                    .map(el => el.textContent.trim())
                    .filter(Boolean)
                    .join(" | ");

            // Dokumenti per printim

            printWindow.document.open();

            printWindow.document.write(`

<!DOCTYPE html>
<html lang="sq">

<head>

<meta charset="UTF-8">

<title>Gjeoportali i Gjakoves - Printimi</title>

<style>

@page {

    size: A4 landscape;

    margin: 8mm;

}

* {

    box-sizing: border-box;

}

body {

    font-family: Arial, sans-serif;

    color: #1e3a5f;

    background: #ffffff;

    margin: 0;

}

.print-sheet {

    max-width: 281mm;

    margin: auto;

}

.print-header {

    text-align: center;

    border-bottom: 2px solid #1e3a5f;

    padding: 5px 0 10px;

}

.print-header h1 {

    margin: 0;

    font-size: 23px;

}

.print-header p {

    margin: 5px 0 0;

    font-size: 12px;

}

.map-frame {

    position: relative;

    border: 1px solid #1e3a5f;

    margin-top: 10px;

    width: 100%;

}

.map-image {

    display: block;

    width: 100%;

    height: auto;

}

.north-arrow {

    position: absolute;

    top: 10px;

    right: 10px;

    width: 44px;

    background: rgba(255,255,255,0.90);

    padding: 5px;

    text-align: center;

}

.scale-container {

    position: absolute;

    left: 2%;

    bottom: 12px;

    background: rgba(255,255,255,0.90);

    padding: 6px 0;

    text-align: center;

    color: black;

    font-size: 10px;

}

.scale-bar {

    height: 7px;

    border: 1px solid black;

    background: linear-gradient(

        to right,

        black 0%,

        black 25%,

        white 25%,

        white 50%,

        black 50%,

        black 75%,

        white 75%,

        white 100%

    );

}

.legend-title {

    font-size: 13px;

    font-weight: bold;

    margin: 10px 0 6px;

}

.legend-grid {

    display: flex;

    flex-wrap: wrap;

    gap: 10px 18px;

}

.legend-item {

    font-size: 10px;

    break-inside: avoid;

}

.legend-item img {

    display: block;

    margin-top: 4px;

    max-width: 100%;

}

.print-footer {

    margin-top: 12px;

    padding-top: 8px;

    border-top: 2px solid #1e3a5f;

    font-size: 10px;

    line-height: 1.6;

    display: flex;

    justify-content: space-between;

    gap: 15px;

}

.print-controls {

    text-align: center;

    margin: 15px;

}

.print-controls button {

    background: #1e3a5f;

    color: white;

    border: none;

    padding: 12px 24px;

    border-radius: 5px;

    cursor: pointer;

    font-size: 14px;

}

@media print {

    .print-controls {

        display: none;

    }

    .print-sheet {

        width: 100%;

    }

    .map-frame {

        break-inside: avoid;

    }

    body {

        print-color-adjust: exact;

        -webkit-print-color-adjust: exact;

    }

}

</style>

</head>

<body>

<div class="print-sheet">

    <header class="print-header">

        <h1 id="map-title"></h1>

        <p>
            Komasacioni dhe te dhenat
            gjeohapesinore
        </p>

    </header>

    <div class="map-frame">

        <img class="map-image"
             id="printed-map">

        <div class="north-arrow">

            <svg viewBox="0 0 40 65"
                 style="transform:rotate(
                     ${northRotation}deg
                 )">

                <text x="20" y="12"
                      text-anchor="middle"
                      font-size="12"
                      font-weight="bold">

                    N

                </text>

                <polygon
                    points="20,17 6,57 20,48"
                    fill="#1e3a5f"/>

                <polygon
                    points="20,17 34,57 20,48"
                    fill="white"
                    stroke="#1e3a5f"/>

            </svg>

        </div>

        <div class="scale-container"
             style="width:${scalePercent}%">

            <div>${scaleLabel}</div>

            <div class="scale-bar"></div>

        </div>

    </div>

    <div class="legend-title">

        LEGJENDA

    </div>

    <div class="legend-grid"
         id="printed-legend">

    </div>

    <footer class="print-footer">

        <div>

            <b>Autor: Lisi Doli</b><br>

            Koordinatat e portalit:
            KosovaRef01 (EPSG:9141)<br>

            Projeksioni i hartes:
            <span id="printed-crs"></span>

        </div>

        <div>

            Data: ${printDate}<br>

            QGIS | GeoServer | OpenLayers<br>

            Burimi: GeoServer – WMS

        </div>

    </footer>

    <div id="printed-attribution"
         style="font-size:9px;margin-top:6px;">

    </div>

</div>

<div class="print-controls">

    <button id="save-pdf">

        Printo / Ruaj ne PDF

    </button>

</div>

</body>

</html>

            `);

            printWindow.document.close();

            const doc = printWindow.document;

            doc.getElementById("map-title")
                .textContent =

                    printTitle.trim() ||
                    "GJEOPORTALI I GJAKOVËS";

            doc.getElementById("printed-map")
                .src = mapImage;

            doc.getElementById("printed-crs")
                .textContent =
                    view.getProjection().getCode();

            doc.getElementById("printed-attribution")
                .textContent =

                    baseSource +

                    (attributionText
                        ? " | " + attributionText
                        : "");

            const legendContainer =
                doc.getElementById("printed-legend");

            if (activeLegend.length === 0) {

                legendContainer.textContent =
                    "Vetem harta baze.";

            }

            activeLegend.forEach(function(item) {

                const element =
                    doc.createElement("div");

                element.className = "legend-item";

                const title =
                    doc.createElement("b");

                title.textContent = item.label;

                const image =
                    doc.createElement("img");

                image.src = item.url;

                element.appendChild(title);

                element.appendChild(image);

                legendContainer.appendChild(element);

            });

            doc.getElementById("save-pdf")
                .addEventListener(
                    "click",
                    async function() {

                        await Promise.allSettled(

                            Array.from(doc.images)
                                .map(img => img.decode())

                        );

                        printWindow.focus();

                        printWindow.print();

                    }
                );

        } catch (error) {

            printWindow.document.body.textContent =
                "Harta nuk u eksportua. " +
                "Kontrolloni shtresat dhe CORS.";

            console.error(error);

        }

    },

    true

);

console.log(
    "Printimi profesional u inicializua."
);

// RESPONSIVE DESIGN - MENYJA E SHTRESAVE

const sidebarToggle = document.getElementById("toggle-sidebar");
const mobileSidebar = document.getElementById("sidebar");

function closeMobileSidebar() {
    mobileSidebar.classList.remove("open");
    sidebarToggle.setAttribute("aria-expanded", "false");
    sidebarToggle.textContent = "☰ Shtresat";
}

sidebarToggle.addEventListener("click", function () {

    const isOpen = mobileSidebar.classList.toggle("open");

    sidebarToggle.setAttribute("aria-expanded", String(isOpen));

    sidebarToggle.textContent = isOpen
        ? "✕ Mbyll"
        : "☰ Shtresat";

    map.updateSize();
});

map.on("singleclick", function () {
    if (window.innerWidth <= 1024) {
        closeMobileSidebar();
    }
});

window.addEventListener("resize", function () {

    if (window.innerWidth > 1024) {
        closeMobileSidebar();
    }

    map.updateSize();
});

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
        closeMobileSidebar();
    }
});


