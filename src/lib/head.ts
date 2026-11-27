export const pageHead = (title: string, description: string) => () => ({
  meta: [
    { title: `${title} · VitaVoice` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · VitaVoice` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ],
});
