import axiosInstance from "./axiosInstance";

/*
  Helpers for the "send login + Wi-Fi details on WhatsApp" feature.
  Used by AddStudent.jsx (after admission) and StudentDetail.jsx (digital card + password reset).
*/

// Loads Wi-Fi details (admin Settings) and the library name (public content).
// Never throws: if something fails, the message is simply built without that part.
export const fetchShareInfo = async () => {
  const [settingsRes, contentRes] = await Promise.allSettled([
    axiosInstance.get("/admin/settings"),
    axiosInstance.get("/content"),
  ]);

  const settings = settingsRes.status === "fulfilled" ? settingsRes.value.data.data : null;
  const content = contentRes.status === "fulfilled" ? contentRes.value.data.data : null;

  return {
    libraryName: content?.libraryName || "Study Space",
    wifi: {
      ssid: settings?.wifiSsid || "",
      password: settings?.wifiPassword || "",
    },
  };
};

/*
  type:
    "admission" -> new student (password known)
    "reset"     -> password was just reset (password known)
    "card"      -> digital-card share (password NOT known, so it is not included)
  expired: if true, Wi-Fi is left out and a renewal note is added.
*/
export const buildCredentialsMessage = ({
  type = "admission",
  libraryName = "Study Space",
  name,
  phone,
  password,
  cardNumber,
  seatNumber,
  shiftNames = [],
  months,
  amount,
  validTill,
  expired = false,
  wifi,
}) => {
  const lines = [];

  lines.push(`📚 *${libraryName}*`, "");

  if (type === "reset") lines.push(`Hello ${name}, your login password has been reset.`, "");
  else if (type === "card") lines.push(`Hello ${name}, here are your library details.`, "");
  else lines.push(`Hello ${name}, welcome! Your admission is complete.`, "");

  const details = [];
  if (cardNumber) details.push(`Library Card No: ${cardNumber}`);
  if (seatNumber) details.push(`Seat No: ${seatNumber}`);
  if (shiftNames.length > 0) details.push(`Shift(s): ${shiftNames.join(", ")}`);
  if (type === "admission" && months && amount) details.push(`Fee paid: ₹${amount} for ${months} month(s)`);
  if (validTill) details.push(`Valid till: ${new Date(validTill).toLocaleDateString("en-IN")}`);
  if (details.length > 0) lines.push("*Your details*", ...details, "");

  lines.push(
    "*Login details*",
    `Website: ${window.location.origin}/`,
    `Phone: ${phone}`,
    password
      ? `Password: ${password}`
      : "Password: the one given at admission (ask the library to reset it if you forgot)",
    ""
  );

  if (expired) {
    lines.push("*Note:* Your membership has expired. Please renew to continue using the library and Wi-Fi.", "");
  } else if (wifi?.ssid) {
    lines.push("*Wi-Fi (works while your membership is active)*", `Name: ${wifi.ssid}`);
    if (wifi.password) lines.push(`Password: ${wifi.password}`);
    lines.push("");
  }

  if (password) lines.push("Please keep your password safe.");

  return lines.join("\n").trim();
};

// Builds an expiry reminder message
export const buildExpiryReminderMessage = ({
  libraryName = "Study Space",
  name,
  admissionDate,
  validTill,
}) => {
  const lines = [
    `⚠️ *Membership Expiry Alert*`,
    `📚 *${libraryName}*`,
    "",
    `Hello *${name}*,`,
    `We noticed that your library membership is *expiring soon/already expired*.`,
    "",
    `📅 *Join Date:* *${new Date(admissionDate).toLocaleDateString("en-IN")}*`,
    `❌ *Expiry Date:* *${new Date(validTill).toLocaleDateString("en-IN")}*`,
    "",
    `Kindly renew your membership to continue library access.`,
    "Thank you!"
  ];
  return lines.join("\n").trim();
};

// api.whatsapp.com/send handles emoji and line breaks more reliably than wa.me on desktop
export const buildWhatsappLink = (phone, message) =>
  `https://api.whatsapp.com/send?phone=91${phone}&text=${encodeURIComponent(message)}`;
