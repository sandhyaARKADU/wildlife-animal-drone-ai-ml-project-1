import requests
import os
from PIL import Image
from io import BytesIO

# Create a simple test image
def create_test_image(width=800, height=600, color=(255, 0, 0)):
    img = Image.new('RGB', (width, height), color)
    img_io = BytesIO()
    img.save(img_io, 'PNG')
    img_io.seek(0)
    return img_io

# Test the environment comparison endpoint
def test_environment_comparison():
    print("Testing environment comparison endpoint...")
    
    url = "http://localhost:5001/api/v1/environment/compare/images"
    
    # Create test images
    img1 = create_test_image(color=(255, 0, 0))
    img2 = create_test_image(color=(0, 255, 0))
    
    # Prepare form data
    files = {
        'file1': ('test1.png', img1, 'image/png'),
        'file2': ('test2.png', img2, 'image/png')
    }
    
    data = {
        'label1': 'Before',
        'label2': 'After',
        'min_confidence': '0.15',
        'sensitivity': 'medium'
    }
    
    try:
        response = requests.post(url, files=files, data=data)
        
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            print("SUCCESS: Comparison completed")
            result = response.json()
            print(f"Response keys: {list(result.keys())}")
            if 'comparison' in result:
                print(f"Comparison results:")
                print(f"- Changes count: {len(result['comparison']['changes'])}")
                print(f"- Overall change score: {result['comparison']['overall_change_score']}")
                if result['comparison']['changes']:
                    print(f"- First change: {result['comparison']['changes'][0]['description']}")
        else:
            print(f"ERROR: {response.text}")
            
    except Exception as e:
        print(f"Exception: {str(e)}")

if __name__ == "__main__":
    test_environment_comparison()
    print("\n---\n")
