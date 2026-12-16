YOU ARE CURSED - drop folder for your own images
=================================================

Put the character images you want to use in THIS folder, named like this
(any of .png .jpg .jpeg .webp .avif works):

  yuji      gojo      megumi    nobara    sukuna
  yuta      maki      toge      nanami    mahito    geto

Example:  gojo.png   sukuna.jpg   yuji.webp

Best results:
  - Portrait (tall) images, at least 1500 px high.
  - Transparent background (PNG/WebP) looks best on the dark scenes,
    but normal backgrounds work too.

Then tell Claude in the chat. Claude will pick the crop, convert every image
to WebP in several sizes and put the results in assets/images/characters/.
The site picks them up automatically by name. Until an image exists, the
character is shown with their name and kanji as typography (never a fake
drawing).

This folder is only an inbox: the website never loads anything from here.
