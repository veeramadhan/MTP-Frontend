export async function loadMtpPackages(fetcher = fetch) {
  const response = await fetcher("https://mtp-backend-45q8.onrender.com/booking/places", {
    signal: AbortSignal.timeout(8000), headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("MTP packages are temporarily unavailable. Please try again.");
  const data = await response.json();
  if (!Array.isArray(data?.places)) throw new Error("MTP returned an invalid package list. Please try again.");
  return groupMtpPackages(data.places);
}

export function groupMtpPackages(places) {
  const groups = {};
  const states = ["Kerala", "Tamil Nadu", "Karnataka", "Goa"];
  const seen = new Set();
  for (const place of places) {
    const state = states.find((item) => item.toLowerCase().replace(/\s+/g, "") === String(place?.state ?? "").trim().toLowerCase().replace(/\s+/g, ""));
    const key = String(place?.id ?? "").trim();
    if (!state || !key || typeof place.title !== "string" || !place.title.trim()) continue;
    const id = `${state}:${key}`;
    if (seen.has(id)) continue;
    seen.add(id);
    (groups[state] ??= []).push({ key, id, state: place.state, title: place.title, location: typeof place.location === "string" ? place.location : "", duration: typeof place.duration === "string" ? place.duration : "", price: typeof place.price === "number" && place.price > 0 ? `₹${place.price.toLocaleString("en-IN")}` : typeof place.price === "string" ? place.price : "Request a quote", route: typeof place.route === "string" ? place.route : "" });
  }
  return groups;
}

export const mtpDestinationImages = {
  Kerala: "/assets/mtp/mtp-kerala-hero.webp",
  "Tamil Nadu": "/assets/mtp/mtp-madurai-temple.webp",
  Karnataka: "/assets/mtp/mtp-coorg-hills.webp",
  Goa: "/assets/mtp/mtp-goa-coast.webp",
};
