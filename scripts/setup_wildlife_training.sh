#!/bin/bash
#
# VisionAI Platform - Wildlife Training Setup Script
# ===================================================
#
# This script sets up a sample wildlife detection training environment.
#
# Usage:
#   chmod +x scripts/setup_wildlife_training.sh
#   ./scripts/setup_wildlife_training.sh
#

set -e

echo "========================================"
echo "  VisionAI Wildlife Training Setup"
echo "========================================"
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Get script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
BACKEND_DIR="$PROJECT_DIR/backend"

echo -e "${CYAN}Project Directory:${NC} $PROJECT_DIR"
echo ""

# Check Python
echo -e "${YELLOW}Checking Python...${NC}"
if command -v python3 &> /dev/null; then
    PYTHON=python3
    echo -e "${GREEN}✓ Python3 found${NC}"
elif command -v python &> /dev/null; then
    PYTHON=python
    echo -e "${GREEN}✓ Python found${NC}"
else
    echo "❌ Python not found. Please install Python 3.9+"
    exit 1
fi

# Check pip
echo -e "${YELLOW}Checking pip...${NC}"
if $PYTHON -m pip --version &> /dev/null; then
    echo -e "${GREEN}✓ pip available${NC}"
else
    echo "❌ pip not found"
    exit 1
fi

# Install dependencies
echo ""
echo -e "${YELLOW}Installing ML dependencies...${NC}"
$PYTHON -m pip install ultralytics torch torchvision --quiet

# Verify installation
echo ""
echo -e "${YELLOW}Verifying installation...${NC}"
$PYTHON -c "
import torch
import ultralytics
print(f'PyTorch: {torch.__version__}')
print(f'Ultralytics: {ultralytics.__version__}')
if torch.cuda.is_available():
    print(f'GPU: {torch.cuda.get_device_name(0)}')
elif hasattr(torch.backends, 'mps') and torch.backends.mps.is_available():
    print('GPU: Apple MPS')
else:
    print('GPU: Not available (using CPU)')
"
echo -e "${GREEN}✓ Dependencies installed${NC}"

# Create sample dataset structure
echo ""
echo -e "${YELLOW}Creating sample dataset structure...${NC}"

DATASET_DIR="$HOME/.visionai/training/datasets/wildlife_demo"
mkdir -p "$DATASET_DIR/images/train"
mkdir -p "$DATASET_DIR/images/val"
mkdir -p "$DATASET_DIR/labels/train"
mkdir -p "$DATASET_DIR/labels/val"

# Create data.yaml
cat > "$DATASET_DIR/data.yaml" << 'EOF'
# Wildlife Detection Dataset
# VisionAI Platform

path: DATASET_PATH
train: images/train
val: images/val

# Class names (0-indexed)
names:
  0: bengal_tiger
  1: asian_elephant
  2: indian_leopard
  3: sambar_deer
  4: wild_boar
  5: indian_bison
  6: sloth_bear
  7: spotted_deer

nc: 8
EOF

# Replace DATASET_PATH with actual path
sed -i.bak "s|DATASET_PATH|$DATASET_DIR|g" "$DATASET_DIR/data.yaml"
rm -f "$DATASET_DIR/data.yaml.bak"

echo -e "${GREEN}✓ Dataset structure created at: $DATASET_DIR${NC}"

# Create sample label format guide
cat > "$DATASET_DIR/LABEL_FORMAT.md" << 'EOF'
# YOLO Label Format

Each image requires a corresponding `.txt` file with the same name.

## Format
Each line in the label file represents one object:
```
class_id x_center y_center width height
```

All values are normalized (0-1):
- `class_id`: Integer (0-7 for this dataset)
- `x_center`: Center X coordinate / image_width
- `y_center`: Center Y coordinate / image_height  
- `width`: Box width / image_width
- `height`: Box height / image_height

## Example

For an image `tiger001.jpg` (1920x1080):
- Tiger at position (500, 300) with size (200, 150)

Label file `tiger001.txt`:
```
0 0.3125 0.3704 0.1042 0.1389
```

Calculation:
- class_id = 0 (bengal_tiger)
- x_center = (500 + 200/2) / 1920 = 0.3125
- y_center = (300 + 150/2) / 1080 = 0.3704
- width = 200 / 1920 = 0.1042
- height = 150 / 1080 = 0.1389

## Class IDs

| ID | Class |
|----|-------|
| 0 | bengal_tiger |
| 1 | asian_elephant |
| 2 | indian_leopard |
| 3 | sambar_deer |
| 4 | wild_boar |
| 5 | indian_bison |
| 6 | sloth_bear |
| 7 | spotted_deer |
EOF

echo -e "${GREEN}✓ Label format guide created${NC}"

# Print summary
echo ""
echo "========================================"
echo -e "${GREEN}  Setup Complete!${NC}"
echo "========================================"
echo ""
echo "Dataset Directory: $DATASET_DIR"
echo ""
echo "Next Steps:"
echo "  1. Add training images to: $DATASET_DIR/images/train/"
echo "  2. Add validation images to: $DATASET_DIR/images/val/"
echo "  3. Create label files in: $DATASET_DIR/labels/train/"
echo "  4. Create label files in: $DATASET_DIR/labels/val/"
echo ""
echo "Label Format Guide: $DATASET_DIR/LABEL_FORMAT.md"
echo ""
echo "To start training:"
echo "  cd $PROJECT_DIR/backend"
echo "  python -m app.main"
echo ""
echo "Then open: http://localhost:5173/training"
echo ""
echo "Or use the Python example:"
echo "  python $SCRIPT_DIR/wildlife_training_example.py"
echo ""
