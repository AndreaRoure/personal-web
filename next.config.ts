import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin();

const isDev = process.env.NODE_ENV === "development";

// Content-Security-Policy sin nonces: la web es estatica y un nonce obligaria
// a renderizar cada pagina en el servidor (y perder la cache de Vercel).
// 'unsafe-inline' en scripts lo necesitan los <script> inline de Next y el
// init de GA. Aun asi bloquea scripts de dominios no listados, <object>,
// <base> inyectado, envio de formularios fuera y que nos metan en iframes.
// Google Analytics solo se carga tras aceptar cookies (CookieConsent.tsx).
const cspHeader = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://www.googletagmanager.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data: https://www.google-analytics.com https://www.googletagmanager.com",
  "font-src 'self'",
  "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  // El articulo vivia en /blog/primer-posts, que llego a estar publicado.
  // Redirigimos para no dejar roto ningun enlace ya compartido.
  async redirects() {
    return [
      {
        source: "/blog/primer-posts",
        destination: "/blog/tecnologia-no-es-neutral",
        permanent: true,
      },
    ];
  },
  // El retrato de "sobre mi" no debe salir en Google Imagenes (aunque el
  // resto de la web si sea indexable). noimageindex en la pagina bloquearia
  // TODAS sus imagenes, no solo esta, asi que va como cabecera HTTP propia
  // del fichero, que es lo que documenta Google para excluir una imagen
  // suelta sin afectar a la pagina que la contiene.
  async headers() {
    return [
      {
        source: "/andrea-about.jpg",
        headers: [{ key: "X-Robots-Tag", value: "noimageindex" }],
      },
      // Cabeceras de seguridad estandar para toda la web. Vercel ya añade
      // Strict-Transport-Security por su cuenta en el dominio propio, estas
      // son las que no vienen por defecto.
      {
        source: "/(.*)",
        headers: [
          // Evita que el navegador intente adivinar el tipo de un fichero
          // servido con un content-type distinto (protege contra ataques
          // que se aprovechan de esa "adivinanza" para ejecutar contenido).
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Nadie puede meter la web en un <iframe> ajeno (clickjacking).
          { key: "X-Frame-Options", value: "DENY" },
          // No se filtra la URL completa como referrer a sitios externos,
          // solo el origen — y nada en absoluto si se navega de https a http.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // La web no usa camara, microfono ni geolocalizacion: se desactivan
          // explicitamente para que ningun script (propio o de terceros,
          // como Google Analytics) pueda pedirlos.
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // HSTS propio para añadir includeSubDomains (el de Vercel no lo
          // lleva). Seguro desde que se quito el CNAME comodin del DNS.
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Content-Security-Policy", value: cspHeader },
        ],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
