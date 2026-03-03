import {
  Facebook,
  Instagram,
  Youtube,
  Mail,
  Phone,
  MapPin,
  Clock,
} from "lucide-react";

function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-cinstit-brown/8 bg-cinstit-secondary">
      <div className="site-container py-12 md:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <h3 className="mb-4 text-lg font-semibold text-cinstit-brown text-center sm:text-left">
                E-cinstit
              </h3>
              <div className="space-y-3">
                <p className="text-sm leading-7 text-cinstit-browndeschis/80 text-center sm:text-left">
                  Magazinul online de încredere pentru produse de calitate la
                  prețuri avantajoase. Oferim o gamă largă de produse pentru
                  toate nevoile tale.
                </p>
                <div className="flex space-x-4 mt-4 justify-center sm:justify-start">
                  <a
                    href="#"
                    className="text-cinstit-browndeschis hover:text-cinstit-brown"
                  >
                    <Facebook size={20} />
                  </a>
                  <a
                    href="#"
                    className="text-cinstit-browndeschis hover:text-cinstit-brown"
                  >
                    <Instagram size={20} />
                  </a>
                  <a
                    href="#"
                    className="text-cinstit-browndeschis hover:text-cinstit-brown"
                  >
                    <Youtube size={20} />
                  </a>
                </div>
              </div>
            </div>

            <div>
              <h3 className="mb-4 text-lg font-semibold text-cinstit-brown text-center sm:text-left">
                Contacte
              </h3>
              <div className="space-y-4">
                <div className="flex items-center space-x-3 justify-center sm:justify-start">
                  <Phone size={16} className="text-cinstit-browndeschis/75" />
                  <span className="text-sm text-cinstit-browndeschis/80">
                    +373 60 68 38 88
                  </span>
                </div>
                <div className="flex items-center space-x-3 justify-center sm:justify-start">
                  <Mail size={16} className="text-cinstit-browndeschis/75" />
                  <span className="text-sm text-cinstit-browndeschis/80">
                    contact@ecinstit.md
                  </span>
                </div>
                <div className="flex items-start space-x-3 justify-center sm:justify-start">
                  <MapPin size={16} className="mt-1 text-cinstit-browndeschis/75" />
                  <span className="text-center text-sm text-cinstit-browndeschis/80 sm:text-left">
                    Strada Ciocana nr. 123
                    <br />
                    Chișinău, Moldova
                  </span>
                </div>
                <div className="flex items-center space-x-3 justify-center sm:justify-start">
                  <Clock size={16} className="text-cinstit-browndeschis/75" />
                  <span className="text-sm text-cinstit-browndeschis/80">Livrare 24h</span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="mb-4 text-lg font-semibold text-cinstit-brown text-center sm:text-left">
                Oferte
              </h3>
              <div className="space-y-3">
                <a
                  href="#"
                  className="block text-center text-sm text-cinstit-browndeschis/80 hover:text-cinstit-brown sm:text-left"
                >
                  Produse în promoție
                </a>
                <a
                  href="#"
                  className="block text-center text-sm text-cinstit-browndeschis/80 hover:text-cinstit-brown sm:text-left"
                >
                  Reduceri de sezon
                </a>
                <a
                  href="#"
                  className="block text-center text-sm text-cinstit-browndeschis/80 hover:text-cinstit-brown sm:text-left"
                >
                  Promoții
                </a>
                <a
                  href="#"
                  className="block text-center text-sm text-cinstit-browndeschis/80 hover:text-cinstit-brown sm:text-left"
                >
                  Produse noi
                </a>
              </div>
            </div>

            <div>
              <h3 className="mb-4 text-lg font-semibold text-cinstit-brown text-center sm:text-left">
                Profil
              </h3>
              <div className="space-y-3">
                <a
                  href="#"
                  className="block text-center text-sm text-cinstit-browndeschis/80 hover:text-cinstit-brown sm:text-left"
                >
                  Contul meu
                </a>
                <a
                  href="#"
                  className="block text-center text-sm text-cinstit-browndeschis/80 hover:text-cinstit-brown sm:text-left"
                >
                  Istoricul comenzilor
                </a>
                <a
                  href="#"
                  className="block text-center text-sm text-cinstit-browndeschis/80 hover:text-cinstit-brown sm:text-left"
                >
                  Lista dorințelor
                </a>
                <a
                  href="#"
                  className="block text-center text-sm text-cinstit-browndeschis/80 hover:text-cinstit-brown sm:text-left"
                >
                  Deconectare
                </a>
              </div>
            </div>
          </div>
        </div>

      <div className="bg-cinstit-brown py-3">
        <div className="site-container flex flex-col items-center justify-between gap-2 sm:flex-row">
          <p className="text-sm text-cinstit-secondary/80">
            © {currentYear} E-cinstit. Toate drepturile rezervate.
          </p>
          <div className="flex space-x-6 text-sm">
            <a
              href="#"
              className="text-cinstit-secondary/80 hover:text-white"
            >
              Termeni și condiții
            </a>
            <a
              href="#"
              className="text-cinstit-secondary/80 hover:text-white"
            >
              Politica de confidențialitate
            </a>
            <a
              href="#"
              className="text-cinstit-secondary/80 hover:text-white"
            >
              Politica de retur
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
