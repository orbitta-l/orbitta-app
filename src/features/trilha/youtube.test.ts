import { describe, expect, it } from "vitest";
import { capaDoVideo, idDoYoutube, urlDoPlayer } from "./youtube";

describe("idDoYoutube", () => {
  it("lê o id dos formatos de link do YouTube", () => {
    expect(idDoYoutube("https://www.youtube.com/watch?v=fUWkVxCv4IQ")).toBe("fUWkVxCv4IQ");
    expect(idDoYoutube("https://youtube.com/watch?feature=share&v=DbKwNEBwZwI&t=30")).toBe("DbKwNEBwZwI");
    expect(idDoYoutube("https://youtu.be/4TLSlavzy84?t=10")).toBe("4TLSlavzy84");
    expect(idDoYoutube("https://www.youtube.com/embed/cOhguRdlr5A")).toBe("cOhguRdlr5A");
    expect(idDoYoutube("https://www.youtube-nocookie.com/embed/JgO8zY8cKVY")).toBe("JgO8zY8cKVY");
  });

  it("devolve null para o que não é vídeo do YouTube", () => {
    expect(idDoYoutube("https://jwt.io/introduction")).toBeNull();
    expect(idDoYoutube("https://www.youtube.com/@canal")).toBeNull();
    expect(idDoYoutube("https://exemplo.invalid/watch?v=fUWkVxCv4IQ")).toBeNull();
    expect(idDoYoutube("não é url")).toBeNull();
  });
});

describe("urlDoPlayer", () => {
  it("usa o domínio sem cookies e começa no segundo pedido", () => {
    expect(urlDoPlayer("fUWkVxCv4IQ", 628)).toBe("https://www.youtube-nocookie.com/embed/fUWkVxCv4IQ?autoplay=1&rel=0&start=628");
  });

  it("sem início, começa do zero", () => {
    expect(urlDoPlayer("DbKwNEBwZwI", null)).toBe("https://www.youtube-nocookie.com/embed/DbKwNEBwZwI?autoplay=1&rel=0");
  });
});

describe("capaDoVideo", () => {
  it("monta a capa do vídeo", () => {
    expect(capaDoVideo("DbKwNEBwZwI")).toBe("https://i.ytimg.com/vi/DbKwNEBwZwI/hqdefault.jpg");
  });
});
