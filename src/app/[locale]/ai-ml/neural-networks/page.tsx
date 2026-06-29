"use client";

import type { ExplainerStep, KeyConcept } from "@/app/_ui/ConceptExplainer";
import MotionFade from "@/app/_animations/MotionFade";
import Section from "@/app/_ui/Section";
import ConceptExplainer from "@/app/_ui/ConceptExplainer";
import RealWorldUseCase, { type UseCase } from "@/app/_ui/RealWorldUseCase";
import dynamic from "next/dynamic";
import VisualizerSkeleton from "@/app/_ui/VisualizerSkeleton";

const NeuralNetVisualizer = dynamic(() => import("./NeuralNetVisualizer"), {
  ssr: false,
  loading: () => <VisualizerSkeleton />,
});

const CODE_EXAMPLE = `# One forward pass through a layer is just matrix math + a non-linearity.
import numpy as np

def relu(z): return np.maximum(0, z)

# A "layer" = weights W, bias b. Inputs x → outputs a.
def layer(x, W, b, activation):
    z = W @ x + b          # weighted sum (linear)
    return activation(z)   # non-linearity makes deep nets expressive

x  = np.array([0.6, 0.3])               # inputs
W1 = np.array([[0.9, -0.6],             # hidden layer weights (3×2)
               [-0.4, 0.8],
               [0.5,  0.5]])
h  = layer(x, W1, np.array([0.1, -0.2, 0.0]), relu)   # hidden activations
out = 1 / (1 + np.exp(-(W2 @ h + b2)))  # sigmoid output (0..1)

# TRAINING (backprop): compute loss, then gradient descent on the weights
# W -= learning_rate * dLoss/dW   ... repeated over many batches.`;

const HOW_IT_WORKS: ExplainerStep[] = [
  {
    title: "The Neuron",
    body: "A neuron takes several inputs, multiplies each by a learned weight, adds a bias, and passes the sum through an activation function. The weights encode 'how much each input matters'; the bias shifts the threshold. That's the entire computational unit — everything else is wiring many of them together.",
  },
  {
    title: "Layers & Forward Propagation",
    body: "Neurons are organized into layers: an input layer, one or more hidden layers, and an output layer. Data flows forward — each layer's outputs become the next layer's inputs — until the network produces a prediction. In practice this is efficient matrix multiplication: outputs = activation(W · inputs + b).",
  },
  {
    title: "Non-Linear Activations",
    body: "Activation functions (ReLU, sigmoid, tanh) introduce non-linearity. This is essential: without it, stacking layers would collapse into a single linear transformation, no matter how deep. Non-linearity is what lets networks approximate complex functions and learn intricate patterns.",
  },
  {
    title: "Learning via Backpropagation",
    body: "Training compares the network's output to the correct answer using a loss function, then backpropagation computes how much each weight contributed to the error (the gradient). Gradient descent nudges every weight a little in the direction that reduces loss. Repeat over many examples and the network learns.",
  },
];

const KEY_CONCEPTS: KeyConcept[] = [
  { term: "Weights & Bias", definition: "Learned parameters: weights scale each input's influence; bias shifts the activation threshold.", icon: "⚖️" },
  { term: "Activation Function", definition: "A non-linearity (ReLU, sigmoid, tanh) applied to a neuron's sum — what makes deep networks expressive.", icon: "📈" },
  { term: "Forward Propagation", definition: "Computing outputs layer by layer from inputs to prediction — a chain of matrix multiplies + activations.", icon: "➡️" },
  { term: "Loss Function", definition: "Measures how wrong the prediction is (e.g. cross-entropy, MSE) — the objective training minimizes.", icon: "🎯" },
  { term: "Backpropagation", definition: "Efficiently computes the gradient of the loss w.r.t. every weight using the chain rule.", icon: "🔙" },
  { term: "Gradient Descent", definition: "Iteratively adjusts weights in the direction that reduces loss, scaled by a learning rate.", icon: "⛰️" },
];

const USE_CASES: UseCase[] = [
  {
    title: "Why 'Just Add More Layers' Isn't Enough",
    scenario: "A beginner builds a deep network for a non-linear classification task but accidentally uses linear (identity) activations everywhere. No matter how many layers they stack, accuracy is no better than a single linear model.",
    problem: "Without non-linear activations, composing linear layers yields another linear function — the depth is wasted. The network literally cannot represent the curved decision boundary the data requires.",
    solution: "Insert non-linear activations (ReLU is the common default) between layers. Now each layer can bend the representation, and the stack can approximate complex, non-linear functions. Accuracy jumps because the network can finally model the data's structure.",
    takeaway: "Depth alone doesn't add power — non-linearity does. Activation functions are what let neural networks learn complex patterns; remove them and a deep net collapses to linear regression.",
  },
  {
    title: "Understanding LLMs From the Ground Up",
    scenario: "An engineer wants to reason about why large language models behave the way they do — context limits, training cost, fine-tuning — but treats them as magic black boxes.",
    problem: "Without the mental model of weights, layers, forward passes, and gradient-based training, higher-level topics (transformers, fine-tuning, quantization, inference cost) feel arbitrary and hard to reason about.",
    solution: "Ground everything in the basics: an LLM is an enormous neural network (billions of weights) doing forward passes of matrix math, trained by gradient descent on next-token prediction. Transformers, attention, LoRA, and quantization all become concrete once you see them as operations on these weights and activations.",
    takeaway: "Neural-network fundamentals are the foundation for all of modern AI. Weights, activations, forward propagation, and backprop are the vocabulary that makes transformers, fine-tuning, and inference optimization comprehensible rather than magical.",
  },
];

export default function NeuralNetworksPage() {
  return (
    <MotionFade>
      <Section
        title="Neural Networks Basics"
        subtitle="The building block of modern AI — neurons, weights and biases, activation functions, forward propagation, and how backpropagation + gradient descent let a network learn."
      >
        <NeuralNetVisualizer />
        <ConceptExplainer
          overview="A neural network is layers of simple units (neurons) that each compute a weighted sum of inputs plus a bias, then apply a non-linear activation. Data flows forward through the layers to a prediction; training uses backpropagation and gradient descent to adjust the weights so predictions improve. This same machinery — scaled to billions of parameters — underlies today's large language models."
          howItWorks={HOW_IT_WORKS}
          keyConcepts={KEY_CONCEPTS}
          codeExample={{ label: "A layer's forward pass", code: CODE_EXAMPLE }}
          whyItMatters="Neural networks are the foundation of deep learning and every modern AI system, from image recognition to LLMs. Understanding neurons, activations, forward propagation, and gradient-based training is the prerequisite for everything that follows — transformers, embeddings, fine-tuning — and is a baseline expectation for AI/ML interviews and informed AI engineering."
          pitfalls={[
            "Omitting non-linear activations — stacked linear layers collapse to a single linear function.",
            "Poor weight initialization or learning rate — training diverges or gets stuck (vanishing/exploding gradients).",
            "Overfitting: a big network memorizes training data; needs regularization, dropout, and validation.",
            "Treating networks as pure magic — without the weights/forward/backprop model, higher concepts feel arbitrary.",
            "Ignoring data quality and scale — model performance is bounded by the data far more than by clever architecture.",
          ]}
        />
        <RealWorldUseCase useCases={USE_CASES} />
      </Section>
    </MotionFade>
  );
}
