import { useState } from "react";

type EducationItem = {
  question: string;
  answer: string;
};

const educationItems: EducationItem[] = [
  {
    question: "What is the difference between 22K and 18K gold?",
    answer:
      "22K gold contains about 91.6% pure gold and is commonly used for traditional jewellery. 18K gold contains 75% pure gold, making it more durable and suitable for modern, everyday designs.",
  },
  {
    question: "How do I know the jewellery is pure?",
    answer:
      "All our gold jewellery is HUID certified, which certifies its purity and authenticity. You can always ask us to explain the hallmark details at the store.",
  },
  {
    question: "Does jewellery price change daily?",
    answer:
      "Yes, gold and silver prices fluctuate daily based on market rates. We follow transparent pricing so you always pay according to the current rate.",
  },
  {
    question: "How should I take care of gold and silver jewellery?",
    answer:
      "Store jewellery separately in soft cloth or boxes, avoid contact with chemicals, and clean gently with a soft cloth. We also offer polishing and care guidance at our store.",
  },
  {
    question: "Can I exchange or redesign old jewellery?",
    answer:
      "Yes, we guide customers through exchange, redesign, and upgrading old jewellery based on purity and current market value.",
  },
];

const JewelleryEducation = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section className="bg-[color:var(--bg-primary)] py-20">
      <div className="max-w-4xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-3">
            Know Your Jewellery
          </h2>
          <p className="text-gray-600">
            Simple answers to common questions, so you can choose with
            confidence.
          </p>
        </div>

        {/* Accordion */}
        <div className="space-y-4">
          {educationItems.map((item, index) => {
            const isOpen = openIndex === index;

            return (
              <div
                key={index}
                className="
                  border rounded-xl overflow-hidden
                  transition-shadow duration-300
                  hover:shadow-md
                "
              >
                <button
                  onClick={() => toggle(index)}
                  className="
                    w-full flex justify-between items-center
                    text-left px-6 py-4
                    bg-[color:var(--bg-secondary)]
                    transition-colors duration-200
                    hover:bg-gray-100
                  "
                >
                  <span className="font-medium text-gray-800">
                    {item.question}
                  </span>
                  <span className="text-[color:var(--accent)] text-xl">
                    {isOpen ? "−" : "+"}
                  </span>
                </button>

                <div
                  className={`px-6 overflow-hidden transition-all duration-300 ${
                    isOpen ? "max-h-40 py-4" : "max-h-0"
                  }`}
                >
                  <p className="text-gray-600 text-sm leading-relaxed">
                    {item.answer}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default JewelleryEducation;
