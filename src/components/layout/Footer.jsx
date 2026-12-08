import {
  FaFacebookF,
  FaTwitter,
  FaInstagram,
  FaLinkedinIn,
  FaWhatsapp,
} from "react-icons/fa";
import { Link } from "react-router";
import { useUser } from "@clerk/clerk-react";
import { useGetSiteContentQuery } from "@/lib/api";
import { mergeContactContent } from "@/lib/defaultSiteContent";
import { Skeleton } from "@/components/ui/skeleton";
import logo from "/assets/hero/logo.png";

const Footer = () => {
  const { user } = useUser();
  const { data: siteContent, isLoading: loadingSiteContent } =
    useGetSiteContentQuery();
  const contact = mergeContactContent(siteContent?.contact);

  const role = user?.publicMetadata?.role;
  const isAdmin = role === "admin";
  const isPartner = role === "hotel_partner" || role === "hotel";

  // Admins get a slim footer without guest-facing links
  if (isAdmin) {
    return (
      <footer className="bg-neutral-950 text-neutral-500 border-t border-white/10 py-5">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <span>
            &copy; {new Date().getFullYear()} StayLux Hospitality · Admin Console
          </span>
          <div className="flex gap-4">
            <Link to="/admin" className="hover:text-white transition-colors">
              Dashboard
            </Link>
          </div>
        </div>
      </footer>
    );
  }

  // Hotel Partners get a slim partner footer (zero admin links)
  if (isPartner) {
    return (
      <footer className="bg-neutral-950 text-neutral-500 border-t border-white/10 py-5">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <span>
            &copy; {new Date().getFullYear()} StayLux Hospitality · Hotel Partner
            Extranet
          </span>
          <div className="flex gap-4">
            <Link to="/partner" className="hover:text-white transition-colors">
              Partner Portal
            </Link>
            <Link to="/terms" className="hover:text-white transition-colors">
              Terms
            </Link>
            <Link
              to="/privacy-policy"
              className="hover:text-white transition-colors"
            >
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    );
  }

  const email = contact?.email || null;
  const phone = contact?.phone || null;
  const whatsappDigits = (contact?.whatsappNumber || "").replace(/[^0-9]/g, "");
  const socials = contact?.socials || null;

  return (
    <footer className="bg-neutral-950 text-white pt-12 pb-20 md:pb-12 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 text-center sm:text-left gap-8">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center justify-center sm:justify-start gap-3">
              <img className="h-11 w-auto" src={logo} alt="StayLux Icon" />
              <h2 className="font-display text-2xl font-bold">StayLux</h2>
            </div>
            <p className="text-sm text-neutral-400 leading-relaxed">
              Curated luxury hotels and suites worldwide. Discover by atmosphere
              and book securely via StayLux verified bank transfers.
            </p>
          </div>

          {/* Discover */}
          <div>
            <h2 className="text-sm uppercase tracking-wider font-bold text-amber-400">
              Discover
            </h2>
            <ul className="mt-3 text-neutral-400 space-y-2 text-sm">
              <li>
                <Link to="/hotels" className="hover:text-white transition-colors">
                  Explore All Hotels
                </Link>
              </li>
              <li>
                <Link
                  to="/destinations"
                  className="hover:text-white transition-colors"
                >
                  Destinations & Guides
                </Link>
              </li>
              <li>
                <Link to="/offers" className="hover:text-white transition-colors">
                  Exclusive Offers & Codes
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-white transition-colors">
                  Help Center & FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* Company & Partners (Zero Admin Links) */}
          <div>
            <h2 className="text-sm uppercase tracking-wider font-bold text-amber-400">
              Company &amp; Partners
            </h2>
            <ul className="mt-3 text-neutral-400 space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/about-us"
                  className="hover:text-white transition-colors"
                >
                  About StayLux
                </Link>
              </li>
              <li>
                <Link
                  to="/contact-us"
                  className="hover:text-white transition-colors"
                >
                  Contact Support
                </Link>
              </li>
              <li>
                <Link
                  to="/become-partner"
                  className="text-amber-300 hover:text-amber-200 transition-colors"
                >
                  List Your Property
                </Link>
              </li>
            </ul>
          </div>

          {/* Support & WhatsApp */}
          <div className="space-y-2.5">
            <h2 className="text-sm uppercase tracking-wider font-bold text-amber-400">
              Reservations Desk
            </h2>
            {loadingSiteContent ? (
              <div className="space-y-2 flex flex-col items-center sm:items-start">
                <Skeleton className="h-4 w-44 bg-neutral-800" />
                <Skeleton className="h-4 w-32 bg-neutral-800" />
              </div>
            ) : (
              <>
                {email && <p className="text-sm text-neutral-400">{email}</p>}
                {phone && <p className="text-sm text-neutral-400">{phone}</p>}
                {whatsappDigits.length >= 7 && (
                  <a
                    href={`https://wa.me/${whatsappDigits}?text=Hello%20StayLux!%20I%20would%20like%20assistance%20with%20a%20hotel%20reservation.`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-lg transition-colors"
                  >
                    <FaWhatsapp className="h-4 w-4" />
                    Chat on WhatsApp
                  </a>
                )}

                {socials &&
                  (socials.facebook ||
                    socials.twitter ||
                    socials.instagram ||
                    socials.linkedin) && (
                    <div className="flex justify-center sm:justify-start space-x-4 pt-2">
                      {socials.facebook && (
                        <a
                          href={socials.facebook}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Facebook"
                          className="text-neutral-400 hover:text-white text-lg"
                        >
                          <FaFacebookF />
                        </a>
                      )}
                      {socials.twitter && (
                        <a
                          href={socials.twitter}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Twitter"
                          className="text-neutral-400 hover:text-white text-lg"
                        >
                          <FaTwitter />
                        </a>
                      )}
                      {socials.instagram && (
                        <a
                          href={socials.instagram}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Instagram"
                          className="text-neutral-400 hover:text-white text-lg"
                        >
                          <FaInstagram />
                        </a>
                      )}
                      {socials.linkedin && (
                        <a
                          href={socials.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="LinkedIn"
                          className="text-neutral-400 hover:text-white text-lg"
                        >
                          <FaLinkedinIn />
                        </a>
                      )}
                    </div>
                  )}
              </>
            )}
          </div>
        </div>

        <div className="border-t border-neutral-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-neutral-500 text-xs">
          <span>
            &copy; {new Date().getFullYear()} StayLux Hospitality. All rights
            reserved.
          </span>
          <div className="flex items-center gap-4">
            <Link
              to="/privacy-policy"
              className="hover:text-white transition-colors"
            >
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-white transition-colors">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
