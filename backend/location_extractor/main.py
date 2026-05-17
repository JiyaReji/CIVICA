from process_image import process_image

def main():
    image_path = input("Enter the image path: ").strip()

    result = process_image(image_path)

    print("\n--- RESULT ---")
    print(result)

if __name__ == "__main__":
    main()
