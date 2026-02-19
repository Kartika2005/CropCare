import torch
import torch.nn as nn
from torchvision.models import mobilenet_v2

def load_model(num_classes, model_path):

    model = mobilenet_v2(weights=None)

    model.classifier[1] = nn.Linear(model.last_channel, num_classes)

    model.load_state_dict(torch.load(model_path, map_location="cpu"))

    model.eval()

    return model
