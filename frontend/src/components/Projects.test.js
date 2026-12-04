import { act, fireEvent, render, screen } from "@testing-library/react";
import Projects from "./Projects";

let intersect;
beforeEach(() => {
  global.fetch = jest.fn().mockResolvedValue({ ok: false });
  window.IntersectionObserver = jest.fn((callback) => {
    return {
      observe: jest.fn((element) => { if (element.tagName === "ARTICLE") intersect = callback; }),
      unobserve: jest.fn(), disconnect: jest.fn(),
    };
  });
});
afterEach(() => { delete window.IntersectionObserver; });

const project = {
  id: "mahakal", name: "M.A.H.A.K.A.L.", description: "A voice AI assistant.",
  technologies: ["React", "FastAPI"], highlights: ["Streaming replies"],
  live_url: "https://mahakal-ai.web.app/", github_url: "https://github.com/arunangshu01/mahakal",
  image: "/mahakal-preview.png", status: "live", featured: true, preview_enabled: true,
};
const renderProject = (changes = {}) => render(<Projects state={{ data: [{ ...project, ...changes }], loading: false }} />);

test("wakes once on visibility, hover and focus, even after remount", async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ status: "up", response_ms: 123 }) });
  const view = renderProject({ id: "flowbench" });
  expect(global.fetch).not.toHaveBeenCalled();
  await act(async () => { intersect([{ isIntersecting: true }]); });
  fireEvent.mouseEnter(screen.getByRole("article"));
  await act(async () => { fireEvent.focus(screen.getByRole("article")); });
  expect(screen.getByText("Up · ~123 ms")).toBeInTheDocument();
  view.unmount();
  renderProject({ id: "flowbench" });
  await act(async () => { intersect([{ isIntersecting: true }]); });
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

test("failed health stays unknown without a latency or retries", async () => {
  global.fetch = jest.fn().mockRejectedValue(new Error("offline"));
  renderProject({ id: "doppel" });
  await act(async () => { fireEvent.mouseEnter(screen.getByRole("article")); });
  expect(screen.getByText("Unknown")).toBeInTheDocument();
  await act(async () => { intersect([{ isIntersecting: true }]); });
  expect(global.fetch).toHaveBeenCalledTimes(1);
  expect(screen.queryByText(/0 ms|Down/i)).not.toBeInTheDocument();
});

test("projects without a backend do not check health", () => {
  global.fetch = jest.fn();
  renderProject({ id: "static-site" });
  fireEvent.mouseEnter(screen.getByRole("article"));
  expect(global.fetch).not.toHaveBeenCalled();
  expect(screen.queryByText("Live app status")).not.toBeInTheDocument();
});

test("renders project content, screenshot and safe external links", () => {
  renderProject();
  expect(screen.getByRole("heading", { name: "M.A.H.A.K.A.L." })).toBeInTheDocument();
  expect(screen.getByText("Streaming replies")).toBeInTheDocument();
  expect(screen.getByRole("img", { name: /Screenshot of/ })).toHaveAttribute("src", "/mahakal-preview.png");
  expect(screen.getByRole("link", { name: /Source code/ })).toHaveAttribute("rel", "noopener noreferrer");
  expect(document.querySelector("iframe")).toBeNull();
});

test("loads a sandboxed demo only on request and unloads on close", () => {
  renderProject();
  fireEvent.click(screen.getByRole("button", { name: /Load live preview/ }));
  const frame = screen.getByTitle("Live preview of M.A.H.A.K.A.L.");
  expect(frame).toHaveAttribute("src", project.live_url);
  expect(frame).toHaveAttribute("sandbox", "allow-scripts allow-same-origin allow-forms");
  expect(frame).toHaveAttribute("allow", "microphone 'none'; camera 'none'; geolocation 'none'");
  fireEvent.click(screen.getByRole("button", { name: /Close live preview/ }));
  expect(document.querySelector("iframe")).toBeNull();
});

test("opens and closes the case study overlay", async () => {
  renderProject({
    case_study: {
      problem: "The problem.", approach: ["Step one."],
      decisions: [{ title: "Chose X", detail: "Because Y." }],
      challenges: ["Hard thing."], outcome: "It worked.",
    },
  });
  fireEvent.click(screen.getByRole("button", { name: /Read case study/ }));
  const dialog = screen.getByRole("dialog", { name: /Case study: M\.A\.H\.A\.K\.A\.L\./ });
  expect(dialog).toBeInTheDocument();
  expect(screen.getByText("The problem.")).toBeInTheDocument();
  expect(screen.getByText("Because Y.")).toBeInTheDocument();
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Close case study" })); });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("case study manages focus, scroll lock and Escape", async () => {
  renderProject({ duration: "October 2026 - Present", case_study: { problem: "P.", approach: ["A."] } });
  expect(screen.getByText("October 2026 - Present")).toBeInTheDocument();
  const trigger = screen.getByRole("button", { name: /Read case study/ });
  trigger.focus();
  fireEvent.click(trigger);
  const close = screen.getByRole("button", { name: "Close case study" });
  expect(close).toHaveFocus();
  expect(document.body.style.overflow).toBe("hidden");
  const links = screen.getByRole("dialog").querySelectorAll("a[href], button");
  links[links.length - 1].focus();
  fireEvent.keyDown(document, { key: "Tab" });
  expect(close).toHaveFocus();
  await act(async () => { fireEvent.keyDown(document, { key: "Escape" }); });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(document.body.style.overflow).toBe("");
  expect(trigger).toHaveFocus();
});

test("hides the case study action when no study exists", () => {
  renderProject();
  expect(screen.queryByRole("button", { name: /Read case study/ })).not.toBeInTheDocument();
});

test("supports private projects and image failure without broken actions", () => {
  renderProject({ live_url: null, github_url: null });
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Load live preview/ })).not.toBeInTheDocument();
  fireEvent.error(screen.getByRole("img", { name: /Screenshot of/ }));
  expect(screen.getByText("Project preview")).toBeInTheDocument();
});

test("rejects unsafe links", () => {
  renderProject({ live_url: "javascript:alert(1)", github_url: "data:text/html,anything" });
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Load live preview/ })).not.toBeInTheDocument();
});

test("empty projects and loading states render gracefully", () => {
  const { rerender } = render(<Projects state={{ data: [], loading: false }} />);
  expect(screen.getByText(/More projects coming soon/)).toBeInTheDocument();
  rerender(<Projects state={{ loading: true }} />);
  expect(screen.getByRole("status")).toBeInTheDocument();
});
