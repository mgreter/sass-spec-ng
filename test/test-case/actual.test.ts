import {fromContents} from '../../lib/spec-directory';
import {mockCompiler} from '../fixtures/mock-compiler';
import TestCase from '../../lib/test-case';
import {SassResult} from '../../lib/test-case/util';

describe('TestCase::actual()', () => {
  async function getResults(contents: string): Promise<SassResult> {
    const dir = await fromContents(contents.trim());
    const test = await TestCase.create(dir, 'sass-mock', mockCompiler(dir));
    const {type, error} = test.result();
    if (type === 'error') throw error;
    return test.actual();
  }

  it('works for output case', async () => {
    const contents = `
<===> input.scss
stdout: OUTPUT
status: 0
<===> output.css
OUTPUT
`;
    expect(await getResults(contents)).toEqual({
      output: 'OUTPUT',
      warning: '',
      isSuccess: true,
    });
  });

  it('works for error case', async () => {
    const contents = `
<===> input.scss
stderr: ERROR
status: 1
<===> output.css
OUTPUT
`;
    expect(await getResults(contents)).toEqual({
      error: 'ERROR',
      isSuccess: false,
    });
  });

  it('works for warning case', async () => {
    const contents = `
<===> input.scss
stdout: OUTPUT
stderr: WARNING
status: 0
<===> output.css
OUTPUT
`;
    expect(await getResults(contents)).toEqual({
      output: 'OUTPUT',
      warning: 'WARNING',
      isSuccess: true,
    });
  });

  it('condenses trailing newlines for a warning', async () => {
    const contents = `
<===> input.scss
stdout: OUTPUT
stderr: "WARNING\n\n"
status: 0
<===> output.css
OUTPUT
`;
    await expect(await getResults(contents)).toEqual({
      output: 'OUTPUT',
      warning: 'WARNING\n',
      isSuccess: true,
    });
  });

  it('errors if multiple inputs defined in the directory', async () => {
    const contents = `
<===> input.scss
stdout: OUTPUT
status: 0
<===> input.sass
stdout: OUTPUT
status: 0
<===> output.css
OUTPUT
`;
    await expect(() => getResults(contents)).rejects.toThrow();
  });

  describe('command args', () => {
    it('passes precision argument to the compiler', async () => {
      const contents = `
<===> options.yml
:precision: 6
<===> input.scss
stdout: OUTPUT
stderr: WARNING
status: 0
<===> output.css
OUTPUT
`.trim();
      const compile = jest.fn(async () => ({
        stdout: '',
        stderr: '',
        status: 0,
      }));
      const compiler = {compile, shutdown() {}};
      const dir = await fromContents(contents.trim());
      await TestCase.create(dir, 'sass-mock', compiler);
      expect(compile).toHaveBeenCalledWith(
        expect.anything(),
        expect.arrayContaining(['--precision', '6']),
      );
    });

    it('passes negative precision to SassC as one argument', async () => {
      const contents = `
<===> options.yml
:precision: -5
<===> input.scss
stdout: OUTPUT
status: 0
<===> output.css
OUTPUT
`.trim();
      const compile = jest.fn(async () => ({
        stdout: '',
        stderr: '',
        status: 0,
      }));
      const dir = await fromContents(contents);
      await TestCase.create(dir, 'libsass', {compile, shutdown() {}});
      expect(compile).toHaveBeenCalledWith(
        expect.anything(),
        expect.arrayContaining(['--precision=-5']),
      );
    });

    it('passes supported output styles to Dart Sass', async () => {
      const contents = `
<===> options.yml
:output_style: compressed
<===> input.scss
stdout: OUTPUT
status: 0
<===> output.css
OUTPUT
`.trim();
      const compile = jest.fn(async () => ({
        stdout: '',
        stderr: '',
        status: 0,
      }));
      const dir = await fromContents(contents);
      await TestCase.create(dir, 'dart-sass', {compile, shutdown() {}});
      expect(compile).toHaveBeenCalledWith(
        expect.anything(),
        expect.arrayContaining(['--style', 'compressed']),
      );
    });

    it('does not pass LibSass-only output styles to Dart Sass', async () => {
      const contents = `
<===> options.yml
:output_style: nested
<===> input.scss
stdout: OUTPUT
status: 0
<===> output.css
OUTPUT
`.trim();
      const compile = jest.fn(async () => ({
        stdout: '',
        stderr: '',
        status: 0,
      }));
      const dir = await fromContents(contents);
      await TestCase.create(dir, 'dart-sass', {compile, shutdown() {}});
      expect(compile).not.toHaveBeenCalledWith(
        expect.anything(),
        expect.arrayContaining(['--style']),
      );
    });

    it('passes output styles to LibSass using SassC syntax', async () => {
      const contents = `
<===> options.yml
:output_style: compact
<===> input.scss
stdout: OUTPUT
status: 0
<===> output.css
OUTPUT
`.trim();
      const compile = jest.fn(async () => ({
        stdout: '',
        stderr: '',
        status: 0,
      }));
      const dir = await fromContents(contents);
      await TestCase.create(dir, 'libsass', {compile, shutdown() {}});
      expect(compile).toHaveBeenCalledWith(
        expect.anything(),
        expect.arrayContaining(['--style', 'compact']),
      );
    });

    it('defaults LibSass output to expanded', async () => {
      const contents = `
<===> input.scss
stdout: OUTPUT
status: 0
<===> output.css
OUTPUT
`.trim();
      const compile = jest.fn(async () => ({
        stdout: '',
        stderr: '',
        status: 0,
      }));
      const dir = await fromContents(contents);
      await TestCase.create(dir, 'libsass', {compile, shutdown() {}});
      expect(compile).toHaveBeenCalledWith(
        expect.anything(),
        expect.arrayContaining(['--style', 'expanded']),
      );
    });
  });
});
