import {fromContents} from '../../lib/spec-directory';
import SpecOptions from '../../lib/spec-directory/options';

describe('SpecDirectory options', () => {
  it('works in the basic case', async () => {
    const dir = await fromContents(
      `
<===> options.yml
:todo:
  - dart-sass
:ignore_for:
  - libsass
:precision: 3
:output_style: compressed
`.trimStart(),
    );
    const options = await dir.options();
    expect(options.getMode('dart-sass')).toEqual('todo');
    expect(options.getMode('libsass')).toEqual('ignore');
    expect(options.precision()).toEqual(3);
    expect(options.outputStyle('dart-sass')).toEqual('compressed');
    expect(options.outputStyle('libsass')).toEqual('compressed');
  });

  it('overrides parent options correctly', async () => {
    const dir = await fromContents(
      `
<===> options.yml
:todo:
  - dart-sass
:ignore_for:
  - libsass
:precision: 3
<===> child/options.yml
:todo:
  - sass-mock
:ignore_for:
  - dart-sass
:warning_todo:
  - libsass
:precision: 4
:output_style: expanded
`.trimStart(),
    );
    const childDir = await dir.atPath('child');
    const options = await childDir.options();
    expect(options.getMode('sass-mock')).toEqual('todo');
    expect(options.getMode('dart-sass')).toEqual('ignore');
    expect(options.isWarningTodo('libsass')).toEqual(true);
    expect(options.precision()).toEqual(4);
    expect(options.outputStyle('dart-sass')).toEqual('expanded');
  });

  it('ignores output styles unsupported by Dart Sass', () => {
    for (const style of ['nested', 'compact']) {
      const options = SpecOptions.fromYaml(`:output_style: ${style}`);
      expect(options.outputStyle('dart-sass')).toBeUndefined();
      expect(options.outputStyle('libsass')).toEqual(style);
    }
  });

  it('defaults each implementation to its native output style', () => {
    const options = SpecOptions.fromYaml('');
    expect(options.outputStyle('dart-sass')).toEqual('expanded');
    expect(options.outputStyle('libsass')).toEqual('nested');
    expect(options.outputStyle('sass-mock')).toBeUndefined();
  });

  it('rejects unknown output styles', () => {
    expect(() => SpecOptions.fromYaml(':output_style: crunched')).toThrow(
      'Unknown :output_style value: crunched',
    );
  });

  it('overrides more than one layer deep', async () => {
    const dir = await fromContents(
      `
<===> options.yml
:precision: 3
:output_style: compressed
<===> deep/child/options.yml
:precision: 4
`.trimStart(),
    );
    const noOptsChild = await dir.atPath('deep');
    expect((await noOptsChild.options()).precision()).toEqual(3);
    const deepChild = await dir.atPath('deep/child');
    expect((await deepChild.options()).precision()).toEqual(4);
  });

  it('dumps options in a format compatible with the Ruby runner', async () => {
    const dir = await fromContents(
      `
<===> options.yml
:todo:
  - dart-sass
:ignore_for:
  - libsass
:precision: 3
:output_style: compressed
`.trimStart(),
    );
    const options = await dir.options();

    expect(options.toYaml()).toEqual(
      `
:todo:
  - dart-sass
:ignore_for:
  - libsass
:precision: 3
:output_style: compressed
`.trimStart(),
    );
  });
});
