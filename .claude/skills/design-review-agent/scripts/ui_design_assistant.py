#!/usr/bin/env python3
"""
Gemini UI Design Assistant
==========================
AI-powered UI/UX analysis and design recommendations using Google's Gemini API.

Works with any web framework: React, Vue, Angular, Svelte, vanilla HTML/CSS/JS, etc.

Author: Claude & Charu
License: MIT
"""

import os
import json
import argparse
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional

try:
    import google.generativeai as genai
except ImportError:
    print("❌ Error: google-generativeai not installed")
    print("Install it with: pip install google-generativeai")
    exit(1)


class UIDesignAssistant:
    """Main class for UI design analysis using Gemini AI"""

    def __init__(self, api_key: Optional[str] = None, project_path: Optional[str] = None, config_path: Optional[str] = None):
        """
        Initialize the design assistant

        Args:
            api_key: Gemini API key (or use GEMINI_API_KEY env var)
            project_path: Path to project to analyze (default: current directory)
            config_path: Path to config file (optional)
        """
        self.api_key = api_key or os.getenv('GEMINI_API_KEY')

        if not self.api_key:
            raise ValueError(
                "Gemini API key not found. Please set GEMINI_API_KEY environment variable "
                "or pass it to the constructor.\n\n"
                "Get your API key at: https://makersuite.google.com/app/apikey"
            )

        genai.configure(api_key=self.api_key)
        # Use gemini-flash-latest which is available in the free tier
        self.model = genai.GenerativeModel('gemini-flash-latest')

        # Set project path
        self.project_path = Path(project_path) if project_path else Path.cwd()

        # Load configuration
        self.config = self.load_config(config_path)

        # Create output directory
        self.output_dir = self.project_path / self.config.get('output_dir', 'design_recommendations')
        self.output_dir.mkdir(exist_ok=True)

    def load_config(self, config_path: Optional[str] = None) -> Dict:
        """Load configuration from file or use defaults"""
        default_config = {
            'output_dir': 'design_recommendations',
            'framework': 'auto',  # auto-detect or specify: react, vue, angular, vanilla
            'include_patterns': ['**/*.js', '**/*.jsx', '**/*.ts', '**/*.tsx', '**/*.vue', '**/*.html', '**/*.css', '**/*.scss'],
            'exclude_patterns': ['**/node_modules/**', '**/dist/**', '**/build/**', '**/.git/**'],
            'max_file_size_kb': 100,
            'analysis_types': ['comprehensive', 'colors', 'components', 'animations', 'layouts']
        }

        if config_path and Path(config_path).exists():
            with open(config_path, 'r') as f:
                user_config = json.load(f)
                default_config.update(user_config)

        return default_config

    def detect_framework(self) -> str:
        """Auto-detect the frontend framework being used"""
        # Check for package.json
        package_json = self.project_path / 'package.json'
        if package_json.exists():
            with open(package_json, 'r') as f:
                try:
                    data = json.load(f)
                    deps = {**data.get('dependencies', {}), **data.get('devDependencies', {})}

                    if 'react' in deps:
                        return 'React'
                    elif 'vue' in deps:
                        return 'Vue'
                    elif '@angular/core' in deps:
                        return 'Angular'
                    elif 'svelte' in deps:
                        return 'Svelte'
                except:
                    pass

        return 'HTML/CSS/JavaScript'

    def find_ui_files(self) -> Dict[str, List[Path]]:
        """Find all UI-related files in the project"""
        ui_files = {
            'components': [],
            'styles': [],
            'pages': []
        }

        for pattern in self.config['include_patterns']:
            for file_path in self.project_path.rglob(pattern):
                # Check if file should be excluded
                should_exclude = any(file_path.match(ex) for ex in self.config['exclude_patterns'])
                if should_exclude:
                    continue

                # Check file size
                if file_path.stat().st_size > self.config['max_file_size_kb'] * 1024:
                    continue

                # Categorize files
                if file_path.suffix in ['.css', '.scss', '.sass', '.less']:
                    ui_files['styles'].append(file_path)
                elif 'component' in file_path.name.lower():
                    ui_files['components'].append(file_path)
                elif file_path.suffix in ['.js', '.jsx', '.ts', '.tsx', '.vue']:
                    ui_files['components'].append(file_path)
                elif file_path.suffix == '.html':
                    ui_files['pages'].append(file_path)

        return ui_files

    def analyze_ui_structure(self) -> Dict:
        """Analyze the current UI code structure"""
        print("🔍 Analyzing UI structure...")

        framework = self.detect_framework()
        print(f"   Detected framework: {framework}")

        ui_files = self.find_ui_files()

        print(f"   Found {len(ui_files['components'])} components")
        print(f"   Found {len(ui_files['styles'])} style files")
        print(f"   Found {len(ui_files['pages'])} pages")

        ui_structure = {
            'framework': framework,
            'components': [],
            'styles': {},
            'pages': []
        }

        # Read components (limit to first 10 to avoid token limits)
        for comp_file in ui_files['components'][:10]:
            try:
                with open(comp_file, 'r', encoding='utf-8') as f:
                    content = f.read()
                    ui_structure['components'].append({
                        'name': comp_file.stem,
                        'path': str(comp_file.relative_to(self.project_path)),
                        'code': content[:2000]  # Limit code preview
                    })
            except Exception as e:
                print(f"   Warning: Could not read {comp_file}: {e}")

        # Read main styles (limit to first 3)
        for style_file in ui_files['styles'][:3]:
            try:
                with open(style_file, 'r', encoding='utf-8') as f:
                    ui_structure['styles'][style_file.name] = f.read()[:3000]
            except Exception as e:
                print(f"   Warning: Could not read {style_file}: {e}")

        # Read pages (limit to first 5)
        for page_file in ui_files['pages'][:5]:
            try:
                with open(page_file, 'r', encoding='utf-8') as f:
                    ui_structure['pages'].append({
                        'name': page_file.stem,
                        'path': str(page_file.relative_to(self.project_path)),
                        'code': f.read()[:2000]
                    })
            except Exception as e:
                print(f"   Warning: Could not read {page_file}: {e}")

        return ui_structure

    def generate_comprehensive_analysis(self, ui_structure: Dict) -> str:
        """Generate comprehensive UI analysis using Gemini"""
        print("🤖 Generating AI-powered design analysis...")

        framework = ui_structure.get('framework', 'Unknown')

        prompt = f"""You are an expert UI/UX designer analyzing a {framework} application.

**Framework:** {framework}

**Components Found:** {len(ui_structure['components'])}
{json.dumps([{'name': c['name'], 'path': c['path']} for c in ui_structure['components']], indent=2)}

**Styles Found:** {len(ui_structure['styles'])} files

**Sample Component Code:**
```
{ui_structure['components'][0]['code'] if ui_structure['components'] else 'No components found'}
```

**Sample Styles:**
```css
{list(ui_structure['styles'].values())[0][:1000] if ui_structure['styles'] else 'No styles found'}
```

**Your Task:**
Provide a comprehensive UI/UX analysis with these sections:

1. **OVERALL IMPRESSION** (2-3 sentences)
   - What works well
   - Main areas for improvement

2. **COLOR SCHEME ANALYSIS**
   - Current color palette assessment
   - Suggested improvements or alternatives
   - Color psychology for this type of app

3. **LAYOUT & STRUCTURE**
   - Current layout strengths/weaknesses
   - Suggested layout improvements
   - Responsive design considerations

4. **USER EXPERIENCE**
   - User flow analysis
   - Pain points
   - Suggested UX improvements

5. **MODERN UI TRENDS**
   - How to incorporate current design trends
   - Animation suggestions
   - Micro-interactions to add

6. **FRAMEWORK-SPECIFIC BEST PRACTICES**
   - {framework}-specific recommendations
   - Component structure improvements
   - Performance optimizations

7. **ACCESSIBILITY**
   - Current accessibility issues
   - WCAG compliance suggestions
   - Inclusive design recommendations

8. **ACTIONABLE NEXT STEPS**
   Prioritized list of top 10 improvements to implement, ordered by impact.

Be specific and actionable. Include color codes, spacing values, and concrete examples.
"""

        try:
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e:
            print(f"❌ Error generating analysis: {e}")
            return f"Error: {str(e)}"

    def generate_color_palette_suggestions(self, app_context: str = "") -> str:
        """Generate modern color palette suggestions"""
        print("🎨 Generating color palette suggestions...")

        prompt = f"""As a UI designer, create 3 modern color palette suggestions.

**Application Context:** {app_context if app_context else "General web application"}

For each palette, provide:
1. **Palette Name** (creative, relevant)
2. **Primary Colors** (with hex codes)
3. **Secondary Colors** (with hex codes)
4. **Accent Colors** (with hex codes)
5. **Background/Neutral Colors** (with hex codes)
6. **CSS Variables Code** (ready to use)
7. **Use Case Description** (when to use each color)
8. **Mood/Psychology** (what feeling this palette evokes)

Make palettes modern, accessible (WCAG AA compliant), and suitable for professional applications.

Format each palette clearly with actual hex codes I can copy-paste into CSS.
"""

        try:
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e:
            print(f"❌ Error generating color palettes: {e}")
            return f"Error: {str(e)}"

    def generate_component_redesigns(self, component_name: str, component_code: str, framework: str) -> str:
        """Generate specific redesign suggestions for a component"""
        print(f"🎯 Generating redesign for {component_name}...")

        prompt = f"""As a {framework} expert, redesign this component: {component_name}

**Current Code:**
```
{component_code}
```

**Provide:**

1. **Current Issues** (list 3-5 problems with current design)

2. **Redesign Concept** (describe the improved version)

3. **Improved Component Code** (complete, production-ready {framework} code)
   - Modern best practices
   - Better state management
   - Improved accessibility
   - Enhanced visual design
   - Smooth animations/transitions

4. **Enhanced Styles** (modern, responsive styles)
   - Use appropriate styling method for {framework}
   - Add smooth transitions
   - Responsive breakpoints
   - Modern effects

5. **Why This is Better** (explain the improvements)

Make it modern, beautiful, and user-friendly.
"""

        try:
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e:
            print(f"❌ Error generating component redesign: {e}")
            return f"Error: {str(e)}"

    def generate_animation_suggestions(self) -> str:
        """Generate animation and micro-interaction suggestions"""
        print("✨ Generating animation suggestions...")

        prompt = """As a UI animation expert, suggest animations and micro-interactions for a modern web application.

Provide:

1. **Page Transitions**
   - Suggested CSS/JS animations with code
   - Smooth navigation effects

2. **Loading States**
   - Progress indicators
   - Skeleton screens
   - Creative loaders
   - Code examples

3. **Micro-Interactions**
   - Button hover effects
   - Form interactions
   - Success/error feedback
   - Data visualization animations
   - Code examples for each

4. **Performance Considerations**
   - How to keep animations smooth
   - GPU acceleration tips
   - When to use CSS vs JS animations

5. **Ready-to-Use CSS Code**
   - Complete keyframe animations
   - Transition utilities
   - Animation timing functions

Make animations feel fluid, smooth, and professional.
"""

        try:
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e:
            print(f"❌ Error generating animation suggestions: {e}")
            return f"Error: {str(e)}"

    def generate_layout_alternatives(self) -> str:
        """Generate alternative layout suggestions"""
        print("📐 Generating layout alternatives...")

        prompt = """As a UI designer, suggest 3 alternative layout approaches for a modern web application.

For each alternative layout, provide:

1. **Layout Name & Concept**

2. **Visual Structure Description**
   - How elements are arranged
   - Use of whitespace
   - Grid/Flexbox approach

3. **Pros & Cons**
   - Benefits of this layout
   - Potential drawbacks

4. **When to Use**
   - Best use cases

5. **CSS Grid/Flexbox Code**
   - Actual implementation code
   - Responsive breakpoints

6. **Screenshot Description**
   - Detailed description of what this would look like

Consider:
- Dashboard-style layouts
- Card-based layouts
- Sidebar navigation
- Split-screen designs
- Mobile-first approaches
"""

        try:
            response = self.model.generate_content(prompt)
            return response.text
        except Exception as e:
            print(f"❌ Error generating layout alternatives: {e}")
            return f"Error: {str(e)}"

    def save_recommendations(self, analysis_data: Dict):
        """Save all design recommendations to files"""
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')

        # Save main analysis
        if 'comprehensive_analysis' in analysis_data:
            analysis_file = self.output_dir / f'ui_analysis_{timestamp}.md'
            with open(analysis_file, 'w') as f:
                f.write(f"# UI Design Analysis - {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n\n")
                f.write(analysis_data['comprehensive_analysis'])
            print(f"✅ Saved comprehensive analysis: {analysis_file.name}")

        # Save color palettes
        if 'color_palettes' in analysis_data:
            palette_file = self.output_dir / f'color_palettes_{timestamp}.md'
            with open(palette_file, 'w') as f:
                f.write(f"# Color Palette Suggestions\n\n")
                f.write(analysis_data['color_palettes'])
            print(f"✅ Saved color palettes: {palette_file.name}")

        # Save component redesigns
        if 'component_redesigns' in analysis_data:
            for comp_name, redesign in analysis_data['component_redesigns'].items():
                comp_file = self.output_dir / f'{comp_name}_redesign_{timestamp}.md'
                with open(comp_file, 'w') as f:
                    f.write(f"# {comp_name} Component Redesign\n\n")
                    f.write(redesign)
                print(f"✅ Saved {comp_name} redesign: {comp_file.name}")

        # Save animations
        if 'animations' in analysis_data:
            anim_file = self.output_dir / f'animations_{timestamp}.md'
            with open(anim_file, 'w') as f:
                f.write(f"# Animation Suggestions\n\n")
                f.write(analysis_data['animations'])
            print(f"✅ Saved animation suggestions: {anim_file.name}")

        # Save layouts
        if 'layouts' in analysis_data:
            layout_file = self.output_dir / f'layout_alternatives_{timestamp}.md'
            with open(layout_file, 'w') as f:
                f.write(f"# Layout Alternatives\n\n")
                f.write(analysis_data['layouts'])
            print(f"✅ Saved layout alternatives: {layout_file.name}")

        # Create summary file
        summary_file = self.output_dir / f'SUMMARY_{timestamp}.md'
        with open(summary_file, 'w') as f:
            f.write(f"# Design Assistant Summary\n\n")
            f.write(f"**Generated:** {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
            f.write(f"**Project Path:** {self.project_path}\n\n")
            f.write(f"## Generated Files\n\n")
            if 'comprehensive_analysis' in analysis_data:
                f.write(f"- Comprehensive Analysis: `ui_analysis_{timestamp}.md`\n")
            if 'color_palettes' in analysis_data:
                f.write(f"- Color Palettes: `color_palettes_{timestamp}.md`\n")
            if 'animations' in analysis_data:
                f.write(f"- Animation Suggestions: `animations_{timestamp}.md`\n")
            if 'layouts' in analysis_data:
                f.write(f"- Layout Alternatives: `layout_alternatives_{timestamp}.md`\n")
            if 'component_redesigns' in analysis_data:
                f.write(f"- Component Redesigns: `*_redesign_{timestamp}.md`\n")

            f.write(f"\n## Quick Start\n\n")
            f.write(f"1. Read the comprehensive analysis first\n")
            f.write(f"2. Review color palette options\n")
            f.write(f"3. Choose component redesigns to implement\n")
            f.write(f"4. Add suggested animations\n")
            f.write(f"5. Consider layout alternatives if needed\n")

        try:
            rel_path = self.output_dir.relative_to(self.project_path)
            print(f"\n✅ All recommendations saved to: {rel_path}/")
        except ValueError:
            # If paths are not relative, just print the absolute path
            print(f"\n✅ All recommendations saved to: {self.output_dir}/")
        print(f"📋 Start with: {summary_file.name}")

    def run_full_analysis(self):
        """Run complete UI design analysis"""
        print("\n" + "="*60)
        print("🎨 Gemini-Powered UI Design Assistant")
        print("="*60 + "\n")

        analysis_data = {}

        # Step 1: Analyze UI structure
        ui_structure = self.analyze_ui_structure()

        if not ui_structure['components'] and not ui_structure['styles']:
            print("\n❌ No UI files found in project!")
            print(f"   Searched in: {self.project_path}")
            print("   Make sure you're running this in the correct directory.")
            return

        # Step 2: Generate comprehensive analysis
        if 'comprehensive' in self.config['analysis_types']:
            analysis_data['comprehensive_analysis'] = self.generate_comprehensive_analysis(ui_structure)

        # Step 3: Generate color palettes
        if 'colors' in self.config['analysis_types']:
            analysis_data['color_palettes'] = self.generate_color_palette_suggestions()

        # Step 4: Generate component redesigns
        if 'components' in self.config['analysis_types']:
            analysis_data['component_redesigns'] = {}
            for component in ui_structure['components'][:5]:  # Limit to 5 components
                redesign = self.generate_component_redesigns(
                    component['name'],
                    component['code'],
                    ui_structure['framework']
                )
                if redesign:
                    analysis_data['component_redesigns'][component['name']] = redesign

        # Step 5: Generate animation suggestions
        if 'animations' in self.config['analysis_types']:
            analysis_data['animations'] = self.generate_animation_suggestions()

        # Step 6: Generate layout alternatives
        if 'layouts' in self.config['analysis_types']:
            analysis_data['layouts'] = self.generate_layout_alternatives()

        # Step 7: Save everything
        self.save_recommendations(analysis_data)

        print("\n" + "="*60)
        print("✅ Design analysis complete!")
        print("="*60 + "\n")


def main():
    """Main entry point with CLI support"""
    parser = argparse.ArgumentParser(
        description='Gemini-powered UI design analysis and recommendations',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  # Analyze current directory
  python ui_design_assistant.py

  # Analyze specific project
  python ui_design_assistant.py -p /path/to/project

  # Use config file
  python ui_design_assistant.py -c config.json

  # Set API key via argument
  python ui_design_assistant.py --api-key YOUR_KEY
        """
    )

    parser.add_argument('-p', '--project', help='Path to project directory (default: current directory)')
    parser.add_argument('-c', '--config', help='Path to config JSON file')
    parser.add_argument('--api-key', help='Gemini API key (or use GEMINI_API_KEY env var)')
    parser.add_argument('-o', '--output', help='Output directory name (default: design_recommendations)')

    args = parser.parse_args()

    print("\n🎨 Gemini UI Design Assistant\n")

    # Check for API key
    api_key = args.api_key or os.getenv('GEMINI_API_KEY')

    if not api_key:
        print("❌ GEMINI_API_KEY environment variable not set")
        print("\n📝 To get started:")
        print("1. Get your API key: https://makersuite.google.com/app/apikey")
        print("2. Set environment variable:")
        print("   export GEMINI_API_KEY='your-api-key-here'")
        print("3. Run this script again")
        return 1

    try:
        # Override config with CLI args if provided
        config_path = args.config
        project_path = args.project or os.getcwd()

        assistant = UIDesignAssistant(api_key, project_path, config_path)

        if args.output:
            assistant.config['output_dir'] = args.output
            assistant.output_dir = Path(project_path) / args.output
            assistant.output_dir.mkdir(exist_ok=True)

        assistant.run_full_analysis()

        print("\n💡 Next Steps:")
        print(f"1. Review the generated recommendations in {assistant.output_dir.relative_to(Path.cwd())}/")
        print("2. Start with the SUMMARY file")
        print("3. Implement the top priority suggestions")
        print("4. Test and iterate!")

    except Exception as e:
        print(f"\n❌ Error: {e}")
        import traceback
        traceback.print_exc()
        return 1

    return 0


if __name__ == "__main__":
    exit(main())
