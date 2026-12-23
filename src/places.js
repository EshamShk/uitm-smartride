// Illustrative zones and prices inherited from the first prototype.
// Coordinates are schematic, not measured GPS coordinates.
export const places = [
  { id: 'uitm', name: 'UiTM Shah Alam', detail: 'Main Gate / Kolej Perindu', x: 38, y: 52, fixedFare: null, distanceKm: 0 },
  { id: 'sek2', name: 'Seksyen 2', detail: 'Medan Selera / Kolej Melati', x: 54, y: 40, fixedFare: 4, distanceKm: 2.1 },
  { id: 'sek7', name: 'Seksyen 7', detail: 'Komersial / Hospital', x: 24, y: 50, fixedFare: 5, distanceKm: 3.4 },
  { id: 'icity', name: 'i-City', detail: 'Central Mall', x: 14, y: 30, fixedFare: 6, distanceKm: 4.5 },
  { id: 'sek6', name: 'Seksyen 6', detail: 'Pasar Moden', x: 48, y: 28, fixedFare: 4, distanceKm: 2.4 },
  { id: 'sek13', name: 'Seksyen 13', detail: 'Stadium / MSU', x: 82, y: 36, fixedFare: 7, distanceKm: 6.2 },
  { id: 'sek9', name: 'Seksyen 9', detail: 'Plaza Masalam', x: 66, y: 44, fixedFare: 6, distanceKm: 4.8 },
  { id: 'sek14', name: 'Seksyen 14', detail: 'SACC / PKNS', x: 64, y: 60, fixedFare: 8, distanceKm: 5.5 },
  { id: 'aeon', name: 'AEON Mall', detail: 'Shah Alam', x: 86, y: 48, fixedFare: null, distanceKm: 7.4 },
  { id: 'ktm', name: 'KTM Komuter', detail: 'Seksyen 19', x: 74, y: 82, fixedFare: null, distanceKm: 8.2 },
];

// Main-campus landmarks. Keep the six most useful stops first for quick selection.
export const campusPlaces = [
  { id: 'campus-teratai', name: 'Kolej Teratai', shortName: 'Teratai', category: 'Residential colleges', aliases: 'KT Teratai residential college hostel' },
  { id: 'campus-seroja', name: 'Kolej Seroja', shortName: 'Seroja', category: 'Residential colleges', aliases: 'KS Seroja residential college hostel' },
  { id: 'campus-cendekia', name: 'Dataran Cendekia', category: 'Student facilities', aliases: 'DC Cendekiawan Cendikia food kiosk anjung' },
  { id: 'campus-engineering', name: 'Kompleks Kejuruteraan', shortName: 'Engineering', category: 'Faculties', aliases: "Engineering Faculty Menara Kejuruteraan Tuanku Abdul Halim Mu'adzam Shah FKE FKM" },
  { id: 'campus-ptar', name: 'Perpustakaan Tun Abdul Razak', shortName: 'PTAR', category: 'Student facilities', aliases: 'PTAR library perpustakaan utama main library' },
  { id: 'campus-sports', name: 'Kompleks Sukan UiTM', shortName: 'Kompleks Sukan', category: 'Sports and gates', aliases: 'Pusat Sukan sports centre complex' },
  { id: 'campus-perindu', name: 'Kolej Perindu', category: 'Residential colleges', aliases: 'KP Perindu hostel' },
  { id: 'campus-delima', name: 'Kolej Delima', category: 'Residential colleges', aliases: 'KD Delima hostel' },
  { id: 'campus-mawar', name: 'Kolej Mawar', category: 'Residential colleges', aliases: 'KM Mawar hostel' },
  { id: 'campus-melati', name: 'Kolej Melati', category: 'Residential colleges', aliases: 'Melati hostel' },
  { id: 'campus-anggerik', name: 'Kolej Anggerik', category: 'Residential colleges', aliases: 'KA Anggerik hostel' },
  { id: 'campus-kenanga', name: 'Kenanga', category: 'Residential colleges', aliases: 'Kolej Kenanga hostel' },
  { id: 'campus-fskm', name: 'Fakulti Sains Komputer dan Matematik', category: 'Faculties', aliases: 'FSKM Al-Khawarizmi Al Khawarizmi computer science mathematics CS' },
  { id: 'campus-fsg', name: 'Fakulti Sains Gunaan', category: 'Faculties', aliases: 'FSG applied sciences' },
  { id: 'campus-fab', name: 'Fakulti Alam Bina', category: 'Faculties', aliases: 'FAB FBE FSPU built environment Kompleks Tahir Majid' },
  { id: 'campus-ilham', name: 'Kompleks Ilham', category: 'Faculties', aliases: 'Art and Design seni lukis seni reka creative arts FSSR' },
  { id: 'campus-law', name: 'Fakulti Undang-Undang', category: 'Faculties', aliases: 'Law FUU Kompleks Cempaka' },
  { id: 'campus-apb', name: 'Akademi Pengajian Bahasa', category: 'Faculties', aliases: 'APB Pusat Bahasa language studies Bangunan Korea' },
  { id: 'campus-budisiswa', name: 'Kompleks Budisiswa', category: 'Student facilities', aliases: 'Budi Siswa Pusat Pelajar HEP student centre' },
  { id: 'campus-health', name: 'Pusat Kesihatan UiTM', category: 'Student facilities', aliases: 'PKU health centre clinic klinik' },
  { id: 'campus-bulatan-seroja', name: 'Bulatan Seroja', category: 'Landmarks', aliases: 'Seroja roundabout Arca Nexus' },
  { id: 'campus-saas', name: 'Menara SAAS', category: 'Landmarks', aliases: 'Sultan Abdul Aziz Shah Menara Ilmu tower' },
  { id: 'campus-datc', name: 'Dewan Agung Tuanku Canselor', category: 'Landmarks', aliases: 'DATC great hall convocation konvo' },
  { id: 'campus-dsb', name: 'Dewan Seri Budiman', category: 'Landmarks', aliases: 'DSB Dewan Sri Budiman' },
  { id: 'campus-masjid', name: 'Masjid UiTM', category: 'Landmarks', aliases: 'Masjid Al-Wathiqu Billah Tuanku Mizan Zainal Abidin mosque Pusat Islam' },
  { id: 'campus-canseleri', name: 'Canseleri UiTM', category: 'Landmarks', aliases: 'Chancellery Canseleri Tuanku Syed Sirajuddin' },
  { id: 'campus-dataran-fauziah', name: 'Dataran Tuanku Fauziah', category: 'Landmarks', aliases: 'Fauziah square' },
  { id: 'campus-stadium', name: 'Stadium & Trek Balapan UiTM', category: 'Sports and gates', aliases: 'Stadium UiTM athletic track running track' },
  { id: 'campus-renang', name: 'Kompleks Renang UiTM', category: 'Sports and gates', aliases: 'kolam renang pool swimming amphitheatre' },
  { id: 'campus-gate-1', name: 'Pintu Utama (Pintu 1)', category: 'Sports and gates', aliases: 'gate 1 main gate entrance campus side' },
  { id: 'campus-gate-2', name: 'Pintu 2', category: 'Sports and gates', aliases: 'gate 2 second entrance campus side' },
];

export const campusQuickPicks = campusPlaces.slice(0, 6);

export function isCampusStop(id) {
  return campusPlaces.some(place => place.id === id);
}
