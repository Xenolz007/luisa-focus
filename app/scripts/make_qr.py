import sys, qrcode
url = sys.argv[1]
img = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, box_size=12, border=3)
img.add_data(url); img.make(fit=True)
img.make_image(fill_color="#34343A", back_color="white").save("../site/qr.png"); print("site/qr.png ->", url)
