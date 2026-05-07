module.exports = {
    name: "Murray Mobile Home Services",
    email: "murraymobileservices@gmail.com",
    phoneForTel: "+13523455383",
    phoneFormatted: "(352) 345-5383",
    address: {
        lineOne: "12021 Fairwinds Rd",
        lineTwo: "",
        city: "Hudson",
        state: "FL",
        zip: "34669",
        country: "US",
        mapLink: "https://maps.app.goo.gl/dTCH5upDU3NV5zgJ6",
    },
    socials: {
        facebook: "https://www.facebook.com/profile.php?id=100084931627181",
        tiktok: "https://www.tiktok.com/@murraymobileflorida",
    },
    //! Make sure you include the file protocol (e.g. https://) and that NO TRAILING SLASH is included
    domain: "https://www.murraymobileservices.com",
    // Passing the isProduction variable for use in HTML templates
    isProduction: process.env.ELEVENTY_ENV === "PROD",
};
