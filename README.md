# Mokeys Restaurant

Run your own cartoon 3D restaurant as chef Mokey. Watch the waiter take orders, choose the right ingredients from the pantry, then cook and serve before the customer's timer runs out. The recipe book lists the ingredients for every dish. Spend your earnings on equipment, staff, menu options, and renovations that change the dining room and increase the price of each dish. Progress saves on the current device.

## Play locally

From this directory, start the development server.

```sh
python3 serve.py
```

Open [http://localhost:3000](http://localhost:3000). The browser game uses WebGL 2 for the interactive restaurant and has a static fallback. On iPhone, open the hosted game in Safari and choose **Add to Home Screen** from the share menu, or see the [iOS build and AdMob setup](ios/README.md) for the Xcode app.

Use the globe in the toolbar to switch among English, Simplified Chinese, Hindi, Spanish, Arabic, French, and Brazilian Portuguese. The game remembers your language and saves restaurant progress separately.

## Ads

The game is free to play. A banner appears between shifts, where players can also choose a rewarded ad to double their tips or get a prep cook for the next shift. They earn every permanent upgrade through play.

The preview uses clearly labeled demo ads. Completing or skipping a demo reward lets you test the flow offline.

To enable web ads, serve the game on the HTTPS domain approved for your AdSense H5 Games Ads account and place the following tag in the `<head>` of `index.html` with your publisher ID.

```html
<meta name="adsense-publisher" content="ca-pub-XXXXXXXXXXXXXXXX">
<meta name="adsense-banner-slot" content="YOUR_DISPLAY_AD_UNIT_ID">
```

Use the numeric ID of a horizontal display unit for the banner slot. The publisher tag enables Google's Ad Placement API for rewards. The banner slot enables the display placement. Rewards are applied when the provider reports completion. Configure site consent and test ad delivery through your [AdSense H5 Games Ads setup](https://developers.google.com/ad-placement/docs/get-started).
