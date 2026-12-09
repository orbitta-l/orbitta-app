import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import logo from "../assets/logo.svg";

const LINKS = [
  { id: "inicio", rotulo: "Início" },
  { id: "obstaculos", rotulo: "O Problema" },
  { id: "solucao", rotulo: "A Solução" },
  { id: "funcionalidades", rotulo: "Funcionalidades" },
  { id: "leis", rotulo: "Nossa Órbita" },
];

const Navbar = () => {
  const [activeSection, setActiveSection] = useState("inicio");
  const [isScrolled, setIsScrolled] = useState(false);
  const [menuAberto, setMenuAberto] = useState(false);
  const navigate = useNavigate();

  // Detecta rolagem para mudar o estilo da navbar
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Detecta qual seção está visível
  useEffect(() => {
    const sections = document.querySelectorAll("section[id]");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { threshold: 0.5 }, // ativa quando 50% da seção está visível
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  // Fecha o menu do celular ao passar para a tela larga ou com Esc
  useEffect(() => {
    if (!menuAberto) return;
    const largura = window.matchMedia("(min-width: 768px)");
    const fecharSeLargo = () => largura.matches && setMenuAberto(false);
    const fecharComEsc = (e: KeyboardEvent) => e.key === "Escape" && setMenuAberto(false);
    largura.addEventListener("change", fecharSeLargo);
    window.addEventListener("keydown", fecharComEsc);
    return () => {
      largura.removeEventListener("change", fecharSeLargo);
      window.removeEventListener("keydown", fecharComEsc);
    };
  }, [menuAberto]);

  return (
    <header
      className={`navbar ${isScrolled || menuAberto ? "navbar-scrolled" : "navbar-default"}`}
      id="navbar"
    >
      <nav className="navbar-content">
        {/* Logo */}
        <a href="#inicio" className="navbar-logo">
          <img src={logo} alt="Orbitta Logo" />
        </a>

        {/* Links */}
        <div className="navbar-links">
          {LINKS.map((l) => (
            <a key={l.id} href={`#${l.id}`} className={`nav-link ${activeSection === l.id ? "active" : ""}`}>
              {l.rotulo}
            </a>
          ))}
        </div>

        {/* Botão */}
        <button className="navbar-button" onClick={() => navigate("/login")}>
          Acessar Plataforma
        </button>

        {/* Menu do celular */}
        <button
          type="button"
          className="navbar-menu-botao"
          onClick={() => setMenuAberto((v) => !v)}
          aria-expanded={menuAberto}
          aria-controls="menu-celular"
          aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
        >
          {menuAberto ? <X strokeWidth={1.5} aria-hidden="true" /> : <Menu strokeWidth={1.5} aria-hidden="true" />}
        </button>
      </nav>

      {menuAberto && (
        <div id="menu-celular" className="navbar-celular">
          {LINKS.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              onClick={() => setMenuAberto(false)}
              className={activeSection === l.id ? "ativo" : ""}
            >
              {l.rotulo}
            </a>
          ))}
          <button type="button" className="navbar-celular-entrar" onClick={() => navigate("/login")}>
            Acessar Plataforma
          </button>
        </div>
      )}

      {/* Estilos locais */}
      <style>{`
        .nav-link.active {
          color: #E09F7D;
        }

        .nav-link.active::after {
          content: "";
          position: absolute;
          bottom: -4px;
          left: 0;
          width: 100%;
          height: 2px;
          background: #E09F7D;
          border-radius: 2px;
        }

        .navbar-menu-botao {
          margin-left: auto;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 2.75rem;
          height: 2.75rem;
          border-radius: 9999px;
          border: 1px solid rgba(255, 255, 255, 0.25);
          background: rgba(9, 15, 36, 0.4);
          color: #ffffff;
          cursor: pointer;
        }

        .navbar-menu-botao svg {
          width: 1.25rem;
          height: 1.25rem;
        }

        .navbar-celular {
          display: flex;
          flex-direction: column;
          gap: 0.25rem;
          padding: 0.5rem 1.25rem 1.25rem;
          background: rgba(9, 15, 36, 0.96);
          border-top: 1px solid rgba(255, 255, 255, 0.1);
        }

        .navbar-celular a {
          color: rgba(255, 255, 255, 0.9);
          text-decoration: none;
          padding: 0.75rem 0.25rem;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }

        .navbar-celular a.ativo {
          color: #ffffff;
          font-weight: 600;
          border-bottom-color: #E09F7D;
        }

        .navbar-celular-entrar {
          margin-top: 0.75rem;
          padding: 0.75rem 1.5rem;
          border-radius: 9999px;
          border: none;
          background: #E09F7D;
          color: #000303;
          font-weight: 600;
          cursor: pointer;
        }

        @media (min-width: 768px) {
          .navbar-menu-botao,
          .navbar-celular {
            display: none;
          }
        }
      `}</style>
    </header>
  );
};

export default Navbar;
