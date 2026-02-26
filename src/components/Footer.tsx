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
    <footer className="bg-cinstit-main">
      <div className="bg-cinstit-brown py-12 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <h3 className="text-white text-xl font-bold mb-6 text-center sm:text-left">
                E-cinstit
              </h3>
              <div className="space-y-3">
                <p className="text-gray-300 text-sm leading-relaxed text-center sm:text-left">
                  Magazinul online de încredere pentru produse de calitate la
                  prețuri avantajoase. Oferim o gamă largă de produse pentru
                  toate nevoile tale.
                </p>
                <div className="flex space-x-4 mt-4 justify-center sm:justify-start">
                  <a
                    href="#"
                    className="text-gray-300 hover:text-white transition-colors"
                  >
                    <Facebook size={20} />
                  </a>
                  <a
                    href="#"
                    className="text-gray-300 hover:text-white transition-colors"
                  >
                    <Instagram size={20} />
                  </a>
                  <a
                    href="#"
                    className="text-gray-300 hover:text-white transition-colors"
                  >
                    <Youtube size={20} />
                  </a>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-white text-xl font-bold mb-6 text-center sm:text-left">
                Contacte
              </h3>
              <div className="space-y-4">
                <div className="flex items-center space-x-3 justify-center sm:justify-start">
                  <Phone size={16} className="text-gray-300" />
                  <span className="text-gray-300 text-sm">
                    +373 60 68 38 88
                  </span>
                </div>
                <div className="flex items-center space-x-3 justify-center sm:justify-start">
                  <Mail size={16} className="text-gray-300" />
                  <span className="text-gray-300 text-sm">
                    contact@ecinstit.md
                  </span>
                </div>
                <div className="flex items-start space-x-3 justify-center sm:justify-start">
                  <MapPin size={16} className="text-gray-300 mt-1" />
                  <span className="text-gray-300 text-sm text-center sm:text-left">
                    Strada Ciocana nr. 123
                    <br />
                    Chișinău, Moldova
                  </span>
                </div>
                <div className="flex items-center space-x-3 justify-center sm:justify-start">
                  <Clock size={16} className="text-gray-300" />
                  <span className="text-gray-300 text-sm">Livrare 24h</span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-white text-xl font-bold mb-6 text-center sm:text-left">
                Oferte
              </h3>
              <div className="space-y-3">
                <a
                  href="#"
                  className="block text-gray-300 hover:text-white transition-colors text-sm text-center sm:text-left"
                >
                  Produse în promoție
                </a>
                <a
                  href="#"
                  className="block text-gray-300 hover:text-white transition-colors text-sm text-center sm:text-left"
                >
                  Reduceri de sezon
                </a>
                <a
                  href="#"
                  className="block text-gray-300 hover:text-white transition-colors text-sm text-center sm:text-left"
                >
                  Promoții
                </a>
                <a
                  href="#"
                  className="block text-gray-300 hover:text-white transition-colors text-sm text-center sm:text-left"
                >
                  Produse noi
                </a>
              </div>
            </div>

            <div>
              <h3 className="text-white text-xl font-bold mb-6 text-center sm:text-left">
                Profil
              </h3>
              <div className="space-y-3">
                <a
                  href="#"
                  className="block text-gray-300 hover:text-white transition-colors text-sm text-center sm:text-left"
                >
                  Contul meu
                </a>
                <a
                  href="#"
                  className="block text-gray-300 hover:text-white transition-colors text-sm text-center sm:text-left"
                >
                  Istoricul comenzilor
                </a>
                <a
                  href="#"
                  className="block text-gray-300 hover:text-white transition-colors text-sm text-center sm:text-left"
                >
                  Lista dorințelor
                </a>
                <a
                  href="#"
                  className="block text-gray-300 hover:text-white transition-colors text-sm text-center sm:text-left"
                >
                  Deconectare
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-cinstit-brown/90 py-4 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center space-y-2 sm:space-y-0">
          <p className="text-gray-300 text-sm">
            © {currentYear} E-cinstit. Toate drepturile rezervate.
          </p>
          <div className="flex space-x-6 text-sm">
            <a
              href="#"
              className="text-gray-300 hover:text-white transition-colors"
            >
              Termeni și condiții
            </a>
            <a
              href="#"
              className="text-gray-300 hover:text-white transition-colors"
            >
              Politica de confidențialitate
            </a>
            <a
              href="#"
              className="text-gray-300 hover:text-white transition-colors"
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
